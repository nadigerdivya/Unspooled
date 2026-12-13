"""
Caption service for the Unspooled infinite scroller.

Flow:  React card --POST /caption {image_url}--> this server
       server downloads image -> BLIP model -> caption text -> JSON back
"""

import io
import os
import threading
import time

import requests
import torch
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel
from transformers import BlipForConditionalGeneration, BlipProcessor

MODEL_NAME = "Salesforce/blip-image-captioning-base"

# Use the Mac's Apple-silicon GPU (MPS) if present, otherwise plain CPU.
# Override with:  UNSPOOLED_DEVICE=cpu uvicorn main:app --port 8000
DEVICE = os.getenv("UNSPOOLED_DEVICE") or ("mps" if torch.backends.mps.is_available() else "cpu")

# One model, many requests: let only one request use the model at a time.
# (Running several generate() calls at once on one GPU/CPU model is slower
# and can crash on MPS. Requests simply wait their turn.)
MODEL_LOCK = threading.Lock()

# --- Load the model once at startup (first run downloads ~1 GB from Hugging Face) ---
print(f"Loading {MODEL_NAME} on {DEVICE} ...")
processor = BlipProcessor.from_pretrained(MODEL_NAME)  # turns an image into tensors
model = BlipForConditionalGeneration.from_pretrained(MODEL_NAME).to(DEVICE)
model.eval()  # inference mode: no training behaviour (e.g. dropout off)
print("Model ready.")

# Simple in-memory cache: image_url -> caption. (Phase 2 swaps this for SQLite/Redis.)
CACHE: dict[str, str] = {}

app = FastAPI(title="Unspooled Caption Service")

# Allow the React dev server to call us from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


class CaptionRequest(BaseModel):
    image_url: str


class CaptionResponse(BaseModel):
    caption: str
    cached: bool
    ms: int  # how long this request took, so you can track latency


def download_image(url: str) -> Image.Image:
    resp = requests.get(url, timeout=10)
    resp.raise_for_status()
    img = Image.open(io.BytesIO(resp.content)).convert("RGB")
    img.thumbnail((512, 512))  # BLIP works at 384px anyway; smaller = faster
    return img


@torch.inference_mode()  # don't track gradients -> less memory, faster
def generate_caption(img: Image.Image) -> str:
    inputs = processor(images=img, return_tensors="pt").to(DEVICE)
    with MODEL_LOCK:
        output_ids = model.generate(**inputs, max_new_tokens=30, num_beams=3, no_repeat_ngram_size=3, repetition_penalty=1.2)
    return processor.decode(output_ids[0], skip_special_tokens=True, clean_up_tokenization_spaces=True).strip()


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_NAME, "device": DEVICE}


# Plain `def` (not `async def`) so FastAPI runs this in a worker thread
# and the slow model call doesn't block other requests.
@app.post("/caption", response_model=CaptionResponse)
def caption(req: CaptionRequest):
    start = time.perf_counter()

    if req.image_url in CACHE:
        ms = int((time.perf_counter() - start) * 1000)
        return CaptionResponse(caption=CACHE[req.image_url], cached=True, ms=ms)

    try:
        img = download_image(req.image_url)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not load image: {e}")

    try:
        text = generate_caption(img)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model failed: {e}")

    CACHE[req.image_url] = text
    ms = int((time.perf_counter() - start) * 1000)
    return CaptionResponse(caption=text, cached=False, ms=ms)