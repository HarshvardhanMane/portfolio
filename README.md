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
| Grab a part | Pull a part out of the 3D camera with a mouse, finger, hand or the buttons, and its project opens |
| Guided tour | The page shows itself in about a minute, with captions and optional voice. Add `#tour` to the address to start it straight away |
| Living cursor | The ring wraps buttons, and says what the 3D camera can do. Only with a mouse, and off when motion is paused |
| Hand control | The webcam turns one hand into a touchscreen for the whole page (below) |
| AI agent | Answers questions and moves the page (below) |
| Job ad check | Finds known skills in an ad by keyword, and names the ones the resume lacks |
| English and German | Page, agent and job ad check |
| Resume PDF | The print styles turn the page into a two-page resume |

Dark colors, a pause button and the system's reduced-motion setting are supported.

## How hand control works

| Hand | Action |
| --- | --- |
| One finger | Scrolls on |
| Two fingers | Scrolls back |
| Fist | Stops |
| Open hand | Moves the cursor. Hold still and the ring fills, then it opens |
| Fingertips together, then spread | Opens it straight away |
| Fist, held | Closes the open window |
| Close the hand on a camera part, pull, then open | Pulls the part out and opens its project |
| Open hand or fist beside the camera | Spreads or closes it |

MediaPipe finds 21 points on the hand. `gestures.js` names the hand's shape by comparing each finger with its own knuckle, so size and distance don't matter. The limits were chosen on one set of HaGRID photos and checked on 143 others. Where a hand was found, one finger was right in 18 of 21, two fingers in 41 of 45 and an open hand in 21 of 23. One and two fingers were never mixed up.

Scrolling starts slowly and stays gentle. To change that, edit `SLOW`, `FAST` and `RAMP`. A fist stops it at once. Opening only works straight after pointing, because a fist can look like fingertips together.

The fitness coach opens inside the page, and the hand can use it there. Other sites open in a new tab. Browsers may block that, because a gesture isn't a click, so the page then shows the link and explains how to allow it.

After opening or scrolling, the hand has to move before holding still works again. Otherwise, whatever lands under a resting hand would open by itself.

The page explains the camera and asks before the browser does. The video is never shown, recorded or sent, and the camera turns off while the tab is hidden. Hand control also stops when the fitness coach starts its own camera.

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
| `cursor.js` | Living cursor |
| `tour.js` | Tour stops and timing. Captions are in `text.js` |
| `app.js` | Page |

## Publish

- **GitHub Pages:** push to `main` and set Settings > Pages > Source to "GitHub Actions". The workflow runs the tests first.
- **Hugging Face:** create a Static Space and upload the files. The settings are at the top of this README.

## Credits

[Three.js](https://threejs.org) (MIT), [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0), [Transformers.js](https://github.com/huggingface/transformers.js), [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), [LFM2.5-350M](https://huggingface.co/onnx-community/LFM2.5-350M-ONNX) (LFM 1.0 license) and the Archivo font (SIL Open Font License).
