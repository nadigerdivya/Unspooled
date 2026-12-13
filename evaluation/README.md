# Evaluation

## File : Stock BLIP captions, hand-labelled. Rows with Set = baseline are counted; rows with Set = error_example are hand-picked examples and are not counted.

## Baseline: stock BLIP (before fine-tuning)

**Model:** Salesforce/blip-image-captioning-base (no fine-tuning)
**Decoding settings:** num_beams=3, max_new_tokens=30, no_repeat_ngram_size=3, repetition_penalty=1.2,clean_up_tokenization_spaces=True
**Input image:** the card thumbnail (thumbnailUrl), resized by the BLIP processor
**Photos:** Picsum #0–#30, taken in order (Set = baseline)
**Labelled by:** hand, by one person, one label per caption (the most serious error if there are several)

### Labels
- Correct: 	Everything the caption claims is true
- Hallucination: Mentions something that is not in the image at all, or claims something that cannot be verified from the image
- Misidentification: Something is there, but it is named as the wrong thing
- Relation: Right objects, wrong position or relationship between them
- Attribute: Right object, wrong property (size, colour, material…)
- Count: Wrong number of objects

### Results (31 photos)

| Label                 | Count | Percentage |
|-----------------------|------:|-----------:|
| Correct               | 24    | 77%        |
| Hallucination         | 4     | 13%        |
| Misidentification     | 1     | 3%         |
| Relation               | 1     | 3%         |
| Attribute              | 1     | 3%         |
| **Total**             | **31** | **100%**   |

### Error Breakdown

- **Hallucination:** Questions #7, #23, #27, #29
- **Misidentification:** Question #9
- **Relation:** Question #3
- **Attribute:** Question #15

### Observations
What BLIP does well

It gets the main subject and setting right about 3 times out of 4: desks, laptops, coffee, beaches, rivers, forests.
Nature scenes are mostly correct (#10–#19: 9 of 10).

Where BLIP fails

Hallucination is the biggest problem (13%). Several errors look like familiar phrases rather than what is in the photo: "fork and knife", "a man sitting on the edge of a cliff looking out at the ocean". The model seems to fall back on word combinations it saw often in training when the image is ambiguous.
Smaller errors: naming objects wrongly (#9), spatial relationships (#3) and size (#15).
Captions are literal and repetitive: several desk photos get almost the same sentence.

What this means for poetic fine-tuning

The goal is a new style (poetic, film-scene captions) without losing accuracy.
The main risk is more hallucination: poetic language invites invented details ("a lone figure watches the tide"). Training captions will follow a strict grounding rule: every concrete thing mentioned must be visible.
Success criteria: captions follow the style guide, and hallucination stays at or below the 13% baseline on the same photos and labels.
Limitations
Small sample: 31 photos, so one photo moves a result by about 3 percentage points. Differences of a few points between models are not meaningful at this size.
One labeller: labels reflect one person's judgement; borderline cases (#29) could be labelled differently.
Not a random sample of Picsum: photos #0–#30 are mostly desk/laptop and nature shots, so people and cities are under-represented.
How to reproduce
Run the caption API (Unspooled-API/main.py) with the settings above.
Open the gallery with npm run dev and read the captions for Picsum #0–#30 (the dev-only id badge shows each photo's id).
Label each caption with the rules above.