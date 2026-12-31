---
title: Harshvardhan Mane
colorFrom: blue
colorTo: yellow
sdk: static
app_file: index.html
pinned: true
---

# Portfolio with an on-device AI agent

A personal site with an agent that answers questions about my resume. It has no server, API key or running cost.

## How the agent works

1. **Search:** BM25 keyword scores are blended with MiniLM sentence embeddings over 25 short facts.
2. **Act:** LFM2.5-350M can call `open_project`, `show_skills` or `show_contact`. Unknown tools and values are dropped.
3. **Write:** the same model answers from the facts that were found. If nothing is close enough, it isn't asked.
4. **Check:** an answer is shown only if its numbers, names and most of its words come from its sources, and it gives no yes/no verdict. Otherwise the facts are quoted.

Small models tend to agree with the question. In testing, this one said I had worked at Google. So a question about something the resume never mentions is answered by code, not by the model.

Before the models are loaded, the agent quotes the best keyword matches. The writing model needs WebGPU. Without it, only the 23 MB search model is downloaded, and the agent quotes the facts it finds.

These checks reduce wrong answers but can't catch all of them, so every answer links to its sources.

## Run it

```bash
npm start
```

Open http://localhost:8000. Run the tests with `npm test` (Node 22, nothing to install).

## Files

| File | Contents |
| --- | --- |
| `knowledge.js` | All resume content, for both the page and the agent |
| `agent.js` | Search, tool calls and answer checks |
| `worker.js` | Loads and runs the models |
| `app.js` | Page and conversation |

## Publish

- **GitHub Pages:** push to `main` and set Settings > Pages > Source to "GitHub Actions". The workflow runs the tests first.
- **Hugging Face:** create a Static Space and upload the files. The settings are at the top of this README.

## Credits

[Transformers.js](https://github.com/huggingface/transformers.js), [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), [LFM2.5-350M](https://huggingface.co/onnx-community/LFM2.5-350M-ONNX) (LFM 1.0 license), and the Familjen Grotesk and Instrument Sans fonts (SIL Open Font License).
