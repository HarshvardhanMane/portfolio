---
title: Harshvardhan Mane
colorFrom: blue
colorTo: yellow
sdk: static
app_file: index.html
pinned: true
---

# Portfolio

A 3D camera comes apart as you scroll. Each part is a project. There is no server, build step, API key, cookie or tracker.

| Feature | How it works |
| --- | --- |
| 3D camera | Drawn in code with Three.js, no model files. It rests when off screen |
| Hand control | The webcam turns one hand into a touchscreen for the whole page (below) |
| AI agent | Answers questions and moves the page (below) |
| Job ad check | Finds known skills in an ad by keyword, and names the ones the resume lacks |
| English and German | Page, agent and job ad check |
| Resume PDF | The print styles turn the page into a two-page resume |

Dark colors, a pause button and the system's reduced-motion setting are supported.

## How hand control works

| Gesture | Action |
| --- | --- |
| Move your hand | Moves the cursor |
| Pinch and move up or down | Scrolls. Let go while moving to flick |
| Quick pinch | Taps the link or button |
| Pinch and swipe sideways | Goes to the next or previous section |
| Open hand or fist, at the 3D camera | Opens or closes it |

MediaPipe finds 21 points on the hand. `gestures.js` compares the gap between thumb and finger with the palm, so distance from the webcam doesn't matter. The limits come from 138 photos in the HaGRID dataset: 21 of 23 pinches were under 0.3, and every open hand was over 0.45. Starting and ending a pinch use different limits, so a shaky hand doesn't tap twice.

The video never leaves the device, and the webcam turns off when the tab is hidden.

## How the agent works

1. **Search:** BM25 keyword scores are blended with MiniLM sentence embeddings over 25 short facts.
2. **Act:** LFM2.5-350M can call `open_project`, `show_skills`, `show_contact`, `set_theme` or `take_apart`. Unknown tools and values are dropped.
3. **Write:** the same model answers from the facts that were found. If nothing is close enough, it isn't asked.
4. **Check:** an answer is shown only if its numbers, names and most of its words come from its sources, and it gives no yes/no verdict. Otherwise the facts are quoted.

Small models tend to agree with the question. In testing, this one said I had worked at Google. So a question about something the resume never mentions is answered by code, not by the model.

Before the models are loaded, the agent quotes the best keyword matches. The writing model needs WebGPU. Without it, only the 23 MB search model is downloaded, and the agent quotes the facts it finds.

These checks reduce wrong answers but can't catch all of them, so every answer links to its sources.

In German, answers are always quoted, because the writing model was only tested in English.

## Run it

```bash
npm start
```

Open http://localhost:8000. Run the tests with `npm test` (Node 22, nothing to install).

## Files

| File | Contents |
| --- | --- |
| `knowledge.js`, `german.js` | All resume content. Change both when something changes |
| `text.js` | Buttons and messages |
| `device.js` | 3D camera |
| `hands.js`, `gestures.js`, `touchless.js` | Hand tracking, gestures, and using the page with them |
| `agent.js`, `worker.js` | Agent logic, and the models it runs |
| `fit.js` | Job ad check |
| `app.js` | Page |

## Publish

- **GitHub Pages:** push to `main` and set Settings > Pages > Source to "GitHub Actions". The workflow runs the tests first.
- **Hugging Face:** create a Static Space and upload the files. The settings are at the top of this README.

## Credits

[Three.js](https://threejs.org) (MIT), [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0), [Transformers.js](https://github.com/huggingface/transformers.js), [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), [LFM2.5-350M](https://huggingface.co/onnx-community/LFM2.5-350M-ONNX) (LFM 1.0 license) and the Archivo font (SIL Open Font License).
