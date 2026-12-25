# Style Guide

## File : The target caption style for fine-tuning BLIP. Used for the teacher model prompt, for reviewing training captions, and for evaluating the fine-tuned model.

## Poetic captions (after fine-tuning)

**Goal:** short, poetic, film-scene captions that stay true to the photo
**Starting point:** stock BLIP, 77% correct but literal (see evaluation README)
**Main risk:** more hallucination; the baseline is already 13%
**Gold examples:** 11, hand-written, one per kind of photo
**Written by:** hand, by one person
**Teacher prompt:** prompts/teacher_v1.md (the version committed before generating the training data)

### Rules
- Length: 6–12 words
- Subject: always name or clearly evoke the main subject of the photo
- Grounding: visible things may be named directly or with a close synonym
- Interpretation: mood, feeling and time may be interpreted
- Places: no specific places or landmarks unless they're unmistakable in the photo
- Tone: poetic, calm, reflective, warm, cinematic
- Feeling over listing: capture the feeling or moment the photo suggests, like a line from a film, while keeping the main subject clear; don't just list what's in it
- Mood words: words like quiet, silent, golden and whisper are fine occasionally, but no single one should appear in more than 10% of captions
- Numbers: only small, unmistakable counts (one or two); for more, "a few" or "several"
- Avoid: clichés like "breathtaking", emojis, openings like "A photo of…" or "This image shows…"
- Format: sentence case, starts with a capital letter, ends with a full stop

### Gold examples (11 photos)

| Picsum id | Stock BLIP caption                                              | Poetic caption                                                      | Words |
|-----------|-----------------------------------------------------------------|---------------------------------------------------------------------|------:|
| #2        | a laptop and a cup of coffee on a wooden table                  | A hushed morning, a clean workspace, and a grounded start each day. | 12    |
| #17       | the path to the beach                                           | A clean trail of warm sand leading straight to the tide.            | 11    |
| #18       | tall grass in a field                                           | Where the wind writes quiet lines across the grass.                 | 9     |
| #121      | a black and white photo of a mountain                           | Between light and dark, the mountain keeps its counsel.             | 9     |
| #104      | a close up of a dream catcher against a blue sky                | Catching quiet wishes out of an open sky.                           | 8     |
| #129      | two people sitting on a bench overlooking the golden gate bridge | Sitting still while the city and the tide move below.               | 10    |
| #219      | a leopard walking down a dirt road                              | Where the wild walks its own road.                                  | 7     |
| #252      | an assortment of different parts for a car                      | Steel, grease, and the promise of motion.                           | 7     |
| #403      | an old typewriter is shown in this image                        | A slow machine in a hurried world, still keeping its pace.          | 11    |
| #493      | a white bowl filled with oats and strawberries                  | Soft oats, sweet berries, and nowhere to rush.                      | 8     |
| #35       | a close up of a cactus's spines                                 | Protected by needles, thriving in the dry.                          | 7     |

### How the examples follow the rules
- Evoking the subject without naming it: #104 ("catching wishes" for a dream catcher), #219 ("the wild" for a leopard)
- Close synonyms: #17 ("trail" for path), #252 ("steel" for car parts), #403 ("machine" for typewriter)
- Interpreted mood and time: #2 ("a grounded start each day"), #493 ("nowhere to rush"), #403 ("a hurried world")
- Landmark left out: #129, where BLIP named the Golden Gate Bridge and the caption says "the city and the tide" instead

### Decisions
Time is interpreted, places are not. "Morning" (#2) can't be seen in a photo any more than "the Himalayas" can. Time is allowed because it carries mood and is harmless if wrong; a wrong place name is a factual error. When evaluating, interpreted time does not count as a hallucination, but place names still do, matching the baseline label for #29.
Attributes like "warm sand" (#17) and "the dry" (#35) count as mood. An attribute that contradicts the photo, such as "warm" on a snowy scene or "rust" on a clean car, counts as an Attribute error.
Numbers: small counts like "two souls" are allowed because they're easy to see; larger counts are not, because both BLIP ("two pigs") and the teacher ("four forks", there were three) got counts wrong.
Mood words are limited, not banned. A caption with "silent" is fine on its own; the problem is overuse across the dataset. A per-caption check can't measure overuse, so it is enforced across the whole dataset instead (each word in at most 10% of captions).
Rules about each caption (length, format, numbers) are checked one caption at a time. Rules about the whole dataset (variety, balance) are checked across all captions.

### Experiment: repeated words
The gold examples first used "quiet" in 5 of 11 captions (45%). In the teacher test, GPT-4.1-mini used it in 9 of 10 captions (90%): models copy and amplify patterns in their examples.
Fixes: "quiet" cut to 2 of 11 gold examples, a prompt rule against overused mood words, and a code check during generation.
Result in the training data: quiet 4%, silent 1%, golden 0%, whisper 0%.
But the habit moved to other words: light 23%, soft 17%, and "lone" in about 12% of the hand-checked sample. Blocking one overused word pushes the model to the next one.
After fine-tuning, measure these words again to see whether BLIP amplifies them further.

### Training data
**Teacher:** GPT-4.1-mini, temperature 0.7, prompts/teacher_v1.md
**File:** training_data/captions.jsonl (one line per photo)
**Photos:** 893 (every Picsum id not ending in 0), at the app's thumbnail size (500 × 650)
**Gold examples:** my own 11 captions used as-is, not the teacher's
**Checks in code:** length, format, numbers, mood words; failing captions regenerated up to 3 times
**Cost:** $0.58

| Result                    | Count |
|---------------------------|------:|
| Captions                  | 893   |
| Passed all checks         | 851   |
| Needed a retry            | 184   |
| Needs review              | 42    |

Needs review: almost all were flagged only for a mood word and accepted within the 10% limit. 6 were flagged for a number and checked by hand against the photo: 5 counts were correct; 1 was wrong (#23, "four forks") and was rewritten.
Hand check of a random sample (35 captions): 0 invented details; 11 poetic (31%), 24 descriptive (69%).

### Data split
Test set: photos whose Picsum id ends in 0 (#0, #10, #20, …), 100 photos. Never used for training.
Training set: the other 893 photos.
Every 10th photo is used rather than a block because Picsum's photos are grouped by photographer (#0–#9 are mostly desks and laptops). A block would put whole subjects on one side of the split.
Gold examples are in the training set (all 11 ids end in 1–9), so their hand-written captions are part of the training data.

### Open items
- Better data: 69% of the training captions are descriptive rather than poetic. A stricter prompt with "don't / do" pairs was tried and not adopted (see evaluation README). Options: a stronger teacher, or two steps (describe what's visible, then rewrite poetically).
- "Figure": the teacher often writes "a lone figure" or "a figure and her dog" for clearly visible people. Asking for a person word instead (a woman, a wanderer, a dreamer) helped, but also made the teacher guess at unclear shapes.
- Templates: repeated sentence patterns such as "A weathered pier stretches into…" (#47, #867).
- Check #17 against the photo: is there sand, and is the sea visible?
- Check #219 against the photo: is it really a leopard? BLIP has misidentified animals before (#169, dogs called pigs).
- No city or street photo among the gold examples yet; consider adding one.