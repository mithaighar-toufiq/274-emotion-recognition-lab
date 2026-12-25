# 274 Emotion Recognition Lab - AI

Describe a facial expression with seven feature sliders or a four-question
guided quiz. A transparent rule system compares the description against
seven hand-written emotion prototypes and ranks the closest matches, with
a schematic face diagram that redraws from the slider values. Runs fully
offline from file:// with no libraries.

## Honest label
This is a rule-based teaching demo, not real facial emotion AI.
It is not deep learning, not a cloud LLM, and it uses no camera. It never sees a
face, never identifies or recognizes any person, and cannot tell what
anyone actually feels. The user describes features in numbers; rules match
that description to the nearest prototype. Real emotion is more complex
than seven labels, and commercial emotion recognition is scientifically
contested. The face on screen is a diagram, not a person.

## How it works
1. Seven features (brow position, eye openness, mouth curve, mouth
   openness, nose wrinkling, cheek raising, jaw tension), each 0-100.
2. Each emotion (happiness, sadness, anger, fear, surprise, disgust,
   neutral) is a hand-written prototype of feature values based on
   textbook facial action descriptions.
3. Score = 100 minus weighted average absolute difference (mouth curve
   counts double). Emotions are ranked by score.
4. The score is a similarity number invented for this demo, not a
   probability. Top-two margins under 5 points are reported as a
   close call.
5. The explanation lists which features match and which differ from the
   winning prototype.

## Known answers
- Each preset sets the exact prototype values, so it classifies as its
  own emotion with similarity 100.
- A strong smile with raised cheeks classifies as Happiness.
- Lowered brows, pressed lips and a clenched jaw classify as Anger.
- Quiz answers for a wrinkled nose and raised upper lip classify as
  Disgust.

## Features
- Presets, sliders with plain-language ends, live schematic face.
- Guided quiz that sets the sliders from word answers.
- Ranked score bars for all seven emotions, margin, close-call warning.
- Saved assessments in localStorage (guarded, browser only), labels
  escaped before display.
- Validation: missing or non-numeric features and unanswered quiz
  questions produce plain error messages.

## Limits
- Matches descriptions to rules; it reads no faces and no feelings.
- One brow axis cannot capture inner-brow raising properly, so sadness
  and fear are approximated.
- Cultural display rules, context and mixed emotions are not modelled.

Built by MITHAIGHAR TOUFIQ
