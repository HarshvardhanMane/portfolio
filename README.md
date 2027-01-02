---
title: Harshvardhan Mane
colorFrom: red
colorTo: yellow
sdk: static
app_file: index.html
pinned: true
---

# Portfolio, with Fuzzy

Fuzzy is a furry AI agent who acts out my projects in nine scenes, answers questions about my resume and eats job ads. There is no server, build step, API key, cookie or tracker.

| Feature | How it works |
| --- | --- |
| Fuzzy | Drawn in code with Three.js, no model files. 38 see-through layers make the fur, which bends with movement and touch |
| Movement | No recorded animation. Each scene is a list of key poses, and springs carry him between them, which gives him weight. His feet stay planted until he has to take a step. While he talks, his mouth shapes follow the sound and his hands join in at fitting words. Left alone, he strolls, scratches his head, watches a star and dozes off |
| Space | A nebula shader, 1500 stars and a neural network of 110 neurons. Signals travel along it, and neurons light up near the pointer or hand |
| Scenes | A flight through the network takes you to the next one. One step at a time by wheel, keys, swipe, menu, hand or tour. "Read as text" shows everything as one page, which is also the PDF |
| AI agent | Answers from 25 facts and shows which ones he used (below) |
| Job ad check | Finds known skills in an ad by keyword, and names the ones the resume lacks |
| Hand control | The webcam lets a hand change scenes, press buttons and stroke the fur (below) |
| Voice | He says his lines aloud, and his mouth follows the sound. The button at the top mutes him (below) |
| Guide | Type "guide me", "quick tour", "take me to the MRI project" or "what is this?". He leads the way, waits while you ask something and then continues. Add `#tour` to the address to start the tour after waking him |
| Languages | English and German |

Slow computers get thinner fur and a softer picture. Reduced motion is supported. Without 3D, the text page opens instead.

## How the agent works

1. **Search:** BM25 keyword scores, blended with MiniLM sentence embeddings once the model is loaded.
2. **Act:** he offers the scene that fits. LFM2.5-350M can also call `open_project`, `show_skills` or `show_contact`. Unknown tools and values are dropped.
3. **Write:** the same model answers from the facts that were found. If nothing is close enough, it isn't asked.
4. **Check:** an answer is shown only if its numbers, names and most of its words come from its sources, and it gives no yes/no verdict. Otherwise the facts are quoted.

Small models tend to agree with the question. In testing, this one said I had worked at Google. So a question about something the resume never mentions is answered by code, not by the model.

Until the model is loaded, and always in German, he quotes the facts. The writing model needs WebGPU. These checks reduce wrong answers but can't catch all of them, so every answer links to its sources.

## How his voice works

His lines and all 25 facts are recorded, in English and German, so there is no speech model to download. `tools/record.py` makes the recordings with Supertonic 3, an open speech model, and raises the pitch. **The voice is AI-generated.**

Answers the AI model writes have no recording. A voice on the visitor's device reads them, but only if it works locally, because some browser voices send the text to a server. If there is none, the words just appear in the bubble.

After changing a line, record it:

```bash
pip install supertonic
python tools/record.py
```

You also need Node and ffmpeg. To give him another voice, change `VOICE` and `PITCH` in that file and add `--all`. Until a line is recorded, the device's voice reads it.

`guide.js` recognizes requests to be guided by rules, not by a model. Anything else is treated as a question.

## How hand control works

| Hand | Action |
| --- | --- |
| One finger, two fingers | Next scene, previous scene |
| Open hand | Strokes Fuzzy. Hold still on a button and it's pressed |
| Fingertips together, then spread | Presses it straight away |
| Fist, held | Closes the open window |

There's no cursor while a hand is in use. Neurons glow where the hand is, and a frame around a button fills up before it's pressed. Moving the mouse brings the cursor back.

MediaPipe finds 21 points on the hand. `gestures.js` names the hand's shape by comparing each finger with its own knuckle, so size and distance don't matter. The limits were chosen on one set of HaGRID photos and checked on 143 others. Where a hand was found, one finger was right in 18 of 21, two fingers in 41 of 45 and an open hand in 21 of 23.

The page asks before the browser does. The video is never shown, recorded or sent, and the camera turns off while the tab is hidden.

## Run it

```bash
npm start
```

Open http://localhost:8000. Run the tests with `npm test` (Node 22, nothing to install).

## Files

| File | Contents |
| --- | --- |
| `knowledge.js`, `german.js` | Resume facts, used by the agent and the studies scene |
| `index.html`, `text.js` | The words in each scene, and their German versions |
| `scenes.js` | Order, colors, actions and lines of the scenes |
| `voice.js`, `lines.js`, `voice/` | His voice, the list of lines to record, and the recordings |
| `guide.js` | Understands "guide me" and similar requests |
| `fuzzy.js` | Fuzzy's body: fur, face, hands, limbs and props |
| `motion.js`, `math.js` | How he moves: springs, feelings, the story he plays in each scene, gestures, flights and steps |
| `space.js` | Nebula, stars, neural network and the flight between scenes |
| `app.js` | The page |
| `agent.js`, `worker.js` | Agent logic, and the models it runs |
| `fit.js` | Job ad check |
| `hands.js`, `gestures.js`, `touchless.js` | Hand tracking, gestures, and using the page with them |
| `cursor.js` | Mouse cursor |

## Publish

Push to `main`. The workflow runs the tests, then publishes to GitHub Pages.

## Credits

[Three.js](https://threejs.org) (MIT), [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0), [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) for the recordings (OpenRAIL-M), [Transformers.js](https://github.com/huggingface/transformers.js), [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), [LFM2.5-350M](https://huggingface.co/onnx-community/LFM2.5-350M-ONNX) (LFM 1.0 license), and the Funnel Display and Funnel Sans fonts (SIL Open Font License).
