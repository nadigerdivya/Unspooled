# Style Guide

## File : The target caption style for fine-tuning BLIP. Used for the teacher model prompt, for reviewing training captions, and for evaluating the fine-tuned model.

## Poetic captions (after fine-tuning)

**Goal:** short, poetic, film-scene captions that stay true to the photo
**Starting point:** stock BLIP, 77% correct but literal (see evaluation README)
**Main risk:** more hallucination; the baseline is already 13%
**Gold examples:** 11, hand-written, one per kind of photo
**Written by:** hand, by one person

### Rules
- Length: 6–12 words
- Structure: free, no restriction on the number of phrases
- Subject: always name or clearly evoke the main subject of the photo
- Grounding: visible things may be named directly or with a close synonym
- Interpretation: mood, feeling and time may be interpreted
- Places: no specific places or landmarks unless they're unmistakable in the photo
- Tone: poetic, calm, reflective, warm, cinematic
- Avoid: clichés like "breathtaking", emojis, openings like "A photo of…" or "This image shows…"
- Format: sentence case, starts with a capital letter, ends with a full stop

### Gold examples (11 photos)

| Picsum id | Stock BLIP caption                                              | Poetic caption                                                  | Words |
|-----------|-----------------------------------------------------------------|-----------------------------------------------------------------|------:|
| #2        | a laptop and a cup of coffee on a wooden table                  | A quiet morning, a clear desk, and a steady start.              | 10    |
| #17       | the path to the beach                                           | A quiet trail of warm sand leading straight to the tide.        | 11    |
| #18       | tall grass in a field                                           | Where the wind writes quiet lines across the grass.             | 9     |
| #121      | a black and white photo of a mountain                           | Between light and dark, the mountain keeps its own counsel.     | 10    |
| #104      | a close up of a dream catcher against a blue sky                | Catching quiet wishes out of an open sky.                       | 8     |
| #129      | two people sitting on a bench overlooking the golden gate bridge | Sitting still while the city and the tide move below.           | 10    |
| #219      | a leopard walking down a dirt road                              | Where the wild walks its own road.                              | 7     |
| #252      | an assortment of different parts for a car                      | Steel, grease, and the quiet promise of motion.                 | 8     |
| #403      | an old typewriter is shown in this image                        | A slow machine in a hurried world, still keeping its own pace.  | 12    |
| #493      | a white bowl filled with oats and strawberries                  | Soft oats, sweet berries, and nowhere to rush.                  | 8     |
| #35       | a close up of a cactus's spines                                 | Protected by needles, thriving in the dry.                      | 7     |

### How the examples follow the rules
- Evoking the subject without naming it: #104 ("catching wishes" for a dream catcher), #219 ("the wild" for a leopard)
- Close synonyms: #17 ("trail" for path), #252 ("steel" for car parts), #403 ("machine" for typewriter)
- Interpreted mood and time: #2 ("a steady start"), #493 ("nowhere to rush"), #403 ("a hurried world")
- Landmark left out: #129, where BLIP named the Golden Gate Bridge and the caption says "the city and the tide" instead

### Decisions
Time is interpreted, places are not. "Morning" (#2) can't be seen in a photo any more than "the Himalayas" can. Time is allowed because it carries mood and is harmless if wrong; a wrong place name is a factual error. When evaluating, interpreted time does not count as a hallucination, but place names still do, matching the baseline label for #29.
Attributes like "warm sand" (#17) and "the dry" (#35) count as mood. An attribute that contradicts the photo, such as "warm" on a snowy scene, counts as an Attribute error.

### Experiment: repeated words
There is deliberately no rule against repeating mood words. The gold examples use "quiet" in 5 of 11 captions (45%) and "its own" in 3 of 11 (27%).
After generating training data, measure how often these phrases appear. After fine-tuning, measure again.
If either share grows well past the examples, the models are copying and amplifying the pattern. Then add a repetition rule and regenerate the data.

### Data split
Test set: photos whose Picsum id ends in 0 (#0, #10, #20, …), about 10% of Picsum. Never used for training.
Every 10th photo is used rather than a block because Picsum's photos are grouped by photographer (#0–#9 are mostly desks and laptops). A block would put whole subjects on one side of the split.
Gold examples may come from any photo, including test photos. They teach the teacher model the style and are never used to train BLIP directly.

### Open items
- Check #17 against the photo: is there sand, and is the sea visible?
- Check #219 against the photo: is it really a leopard? BLIP has misidentified animals before (#169, dogs called pigs).
- No city or street photo among the gold examples yet; consider adding one.