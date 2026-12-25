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

## Teacher model: choosing who writes the training captions

**Candidates:** GPT-4.1-mini (OpenAI API) and Gemma 3 4B (local, Ollama, 8 GB Mac)
**Prompt:** prompts/teacher_v1.md (rules + 11 gold examples)
**Settings:** same prompt for both, system/user message layout, temperature=0.7, max_tokens=60
**Input image:** the card thumbnail (500 × 650), the same size the app captions
**Photos:** 10 test photos, including six hard ones from the baseline (#3, #7, #9, #23, #27, #64, #111, #129, #169, #185)
**Labelled by:** hand, by one person, against the style guide

### Why a teacher model
Fine-tuning needs hundreds of examples of photo + the caption I want. I had 11 (my gold examples).
Writing ~900 captions by hand would take 15+ hours, and no existing dataset is in this style.
So a larger AI model (the teacher) writes the captions in my style, and BLIP is trained on them. This is called distillation: a large, expensive model teaches a small, cheap one.
Prompting stock BLIP can't produce the style. On photo #0, its loss for my poetic caption (4.25) was almost as high as for a wrong caption (4.93), compared with 0.72 for its own caption.
Risk: BLIP learns whatever is in the training captions, mistakes included. So the teacher was tested before generating any data.

### Labels
- Factual error: the caption claims something that isn't in the photo (an invented object, place, colour or number)
- Subject missing: the main subject is neither named nor clearly evoked
- Overused mood word: uses quiet, silent, golden or whisper (fine occasionally; a problem when most captions use them)

### Results (10 photos)

| Check                 | GPT-4.1-mini | Gemma 3 4B |
|-----------------------|-------------:|-----------:|
| Factual errors        | 1            | 4          |
| Subject missing       | 1            | 3          |
| Overused mood words   | 7 / 10       | 10 / 10    |
| Speed per caption     | ~1.5 s       | ~10 s      |
| Cost per caption      | ~$0.00047    | free       |

### Error Breakdown

- **GPT-4.1-mini, Count:** Photo #23 ("four forks", there are three)
- **GPT-4.1-mini, Subject missing:** Photo #3 (no person or phone)
- **Gemma, Attribute:** Photo #111 ("rusting", the car is clean), Photo #169 ("golden noses", the dogs are brown)
- **Gemma, Hallucination:** Photo #111 ("California", a place not visible in the photo), Photo #185 (no desert or sand, described as light and hue)
- **Gemma, Subject missing:** Photos #3, #64, #129

### Observations
What the teacher test showed

Both teachers avoided BLIP's baseline hallucinations: no man on the cliff (#27), no knife (#23), no tree (#185).
Models amplify patterns in their examples. My gold examples used "quiet" in 5 of 11 (45%); GPT used it in 9 of 10 captions (90%). After cutting "quiet" to 2 examples and adding a rule, GPT still used banned words in 7 of 10.
A prompt guides but doesn't guarantee. Length, format, banned words and numbers are therefore checked in code during generation, and failing captions are regenerated.
Gemma wrote some of the most evocative lines ("Ink bleeds onto paper in quiet contemplation.") but invented details and repeated the same error across runs ("rust" three times). Smaller models follow instructions less reliably.
Sounding better isn't being better: Gemma's best-sounding caption for #169 described the wrong colour.
Exact numbers are risky: BLIP ("two pigs") and GPT ("four forks") both got counts wrong.

Decision

Teacher: GPT-4.1-mini. Most accurate (1 factual error vs 4), follows the rules more often, about 6× faster.

Cost

Tokens per caption: 1,143 input (prompt + image), 11 output. Price: $0.40 per 1M input, $1.60 per 1M output.
Per caption: ~$0.00047. Training data (~900 captions, +30% for retries): ~$0.56.
96% of the cost is the input (the prompt and image), not the caption.

| Captions              | API          | Fine-tuned BLIP |
|-----------------------|-------------:|----------------:|
| 1,000                 | ~$0.47       | $0              |
| 1,000,000             | ~$475        | $0 (own server) |

Calling the API for every caption would also add ~1.5 s of network delay and depend on an outside service. That's the case for fine-tuning a small model.
Limitations
Small sample: 10 test photos and one labeller. Enough to choose a teacher, not to measure it precisely.
Randomness: captions vary between runs (temperature 0.7), so a single caption can be better or worse by chance.
Overlap: #129 is also a gold example (its caption is in the prompt), so it isn't a fair test photo.
How to reproduce
Run notebooks/02_teacher_test.ipynb with the settings above (OpenAI key in .env, Ollama running with gemma3:4b).
Label each caption with the rules above.

## Training data: quality check

**Teacher:** GPT-4.1-mini, temperature=0.7, prompts/teacher_v1.md
**File:** training_data/captions.jsonl (one line per photo)
**Photos:** 893 training photos (every Picsum id not ending in 0), at the card thumbnail size (500 × 650)
**Checked by:** code on every caption; by hand on a random sample of 35 (seed 7), each against its photo
**Cost:** $0.58 (estimate was $0.56)

### Labels
- Invented: the caption claims something that isn't in the photo (an object, person, place, colour or number)
- Poetic: clearly suggests a feeling, story or image beyond what is shown
- Descriptive: accurate, but mostly lists what is visible (borderline cases counted as descriptive)

### Results (code checks, 893 captions)

| Check                 | Count | Percentage |
|-----------------------|------:|-----------:|
| Passed first time     | 709   | 79%        |
| Passed after a retry  | 142   | 16%        |
| Needed review         | 42    | 5%         |
| **Total**             | **893** | **100%** |

### Results (hand check, 35 captions)

| Label                 | Count | Percentage |
|-----------------------|------:|-----------:|
| Invented              | 0     | 0%         |
| Poetic                | 11    | 31%        |
| Descriptive           | 24    | 69%        |
| **Total**             | **35** | **100%**  |

### Error Breakdown

- **Needed review, mood word only:** 36 captions; accepted, with each mood word kept under 10% of all captions
- **Needed review, number:** Photos #23, #209, #383, #596, #677, #999; checked against the photo. 5 counts were correct; #23 ("four forks", there are three) was rewritten
- **Descriptive examples:** #47 ("A weathered pier stretches into the calm, shadowed sea."), #596, #999
- **Vague person words:** #494 ("A solitary figure and her dog", a woman clearly holding her dog), #685, #1044

### Observations
What the data does well

Accurate: no invented details in 35 hand-checked captions.
The code checks did real work: 184 captions (21%) broke a rule on the first try and were regenerated.
Counts flagged by code were mostly right (5 of 6). Code can flag a possible error; only a person can confirm it.

Where the data falls short

Mostly descriptive (69%). The prompt's grounding rules push the teacher towards safe description.
The overused-word habit moved: light 23%, soft 17%, "lone" in about 12% of the sample, after quiet/silent/golden/whisper were limited.
"Figure" is used for clearly visible people, and some sentence templates repeat ("A weathered pier stretches into…").

What this means for fine-tuning

The data is accurate, so it should not teach BLIP to hallucinate. It is only partly poetic, so the fine-tuned model is expected to write richer descriptions rather than fully poetic lines.
Decision: train on this data first and measure; improve the data in a second round if the captions are too descriptive.
Limitations
Small sample: 35 captions hand-checked out of 893.
One labeller: "poetic" vs "descriptive" is a judgement call; borderline cases were counted as descriptive.
How to reproduce
Run notebooks/03_generate_training_data.ipynb (OpenAI key in .env). The run is resumable: photos already in captions.jsonl are skipped.
The hand-check sample is random.Random(7).sample(...) in the notebook, so it is the same 35 every time.

## Prompt experiment: a stricter teacher prompt (not adopted)

**Prompt:** prompts/teacher_v1.md plus extra rules for people, numbers and templates, a list of words to use sparingly, and 4 don't / do pairs (listed below)
**Candidates:** GPT-4.1-mini and Gemma 3 4B
**Settings:** same as the teacher test
**Photos:** the same test photos as the teacher test (#129 replaced by #81)
**Labelled by:** hand, by one person

### Results (10 photos)

| Check                 | GPT, stricter   | Gemma, stricter | GPT, training data |
|-----------------------|----------------:|----------------:|-------------------:|
| Poetic                | ~1–2 / 10       | ~7 / 10       | 31%                  |
| Invented / wrong      | 2               | 2             | 0 / 35               |
| Subject missing       | 0–1             | 3–4           | rare                 |
| "quiet"               | 6 / 10          | 3 / 10        | 4% (with code limit) |

### Error Breakdown

- **GPT, Count:** Photo #23 ("four forks", there are three), despite the numbers rule
- **GPT, Hallucination (likely):** Photo #27 ("a few surfers" for unclear dots in the water)
- **Gemma, Attribute:** Photo #111 ("weathered", the car is clean)
- **Gemma, Misidentification:** Photo #23 ("silver branches" for forks)
- **Gemma, Subject missing:** Photos #169 (no dogs), #185 (no desert), #64 (no flowers)

### Observations
What the experiment showed

Naming words to avoid made them more common: after listing "quiet" and "soft" as words to use sparingly, GPT used "quiet" in 6 of 10 and "soft" in 5 of 10.
Pushing the teacher to say who is in the photo made it guess: the unclear dots in #27 became "surfers".
Prompt changes interact: fixing one problem (vague people) created another (guessing).
Gemma was again the more poetic writer and again the less accurate one. Across three tests, GPT is accurate but descriptive; Gemma is poetic but inaccurate. Neither gives both in one step.

Decision

Keep prompts/teacher_v1.md as it was and the training data it produced. The extra rules and don't / do pairs are recorded here for a future round.
Ideas for better data: a stronger teacher model, or two steps (describe only what is visible, then rewrite that description poetically).
Limitations
10 photos, one labeller, and randomness between runs (temperature 0.7).
How to reproduce
Add the extra rules and don't / do pairs below to prompts/teacher_v1.md, then run notebooks/02_teacher_test.ipynb.

Extra rules tried
- Use these sparingly and prefer fresher words: soft, light, lone, endless, fading, weathered, quiet
- When a person is clearly visible, call them what they are (a man, a woman, a child) or use a poetic word that still means a person (a wanderer, a dreamer); avoid "figure", "soul" or "heart"
- Don't fall into a formula like "A [adjective] [thing] stretches into the [adjective] [place]"

Don't / do pairs tried

| Photo shows | Don't | Do |
|---|---|---|
| a woman holding her dog in a beam of light | A solitary figure and her dog, touched by a shaft of light. | In a single pale beam, a woman holds her dog close. |
| a black and white photo of a pier | A weathered pier stretches into the calm, shadowed sea. | A pier reaches out, as if waiting for something to return. |
| a man sitting on a rock above the clouds | A lone figure perched above a sea of endless clouds. | Above a white tide of clouds, a wanderer keeps watch. |
| a man standing by a river, with mist in the air | A lone figure stands where the river meets the mist. | By the misty river, a dreamer listens to the current. |