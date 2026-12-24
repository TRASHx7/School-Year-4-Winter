---
name: lecture-video-maker
description: Turns lecture slides or notes (PDF, PPTX, a chapter) into a recorded-style lecture video with a natural AI voice, slides that build in step with the narration, a laser pointer, pen notes, captions and chapters. Use when the user asks for a narrated, voiced or recorded lecture, or a lecture video, from course material. Not for a study guide, a slide deck alone, or a podcast.
---

# Lecture video maker

Output: one 1080p MP4 that feels like a professor recorded it. Diagrams appear as they are explained, a red pointer moves to the block being discussed, and red handwriting adds the remarks a professor would write by hand.

`S` below is this skill's `scripts` folder. `PY` is `~/.cache/lecture-video/venv/bin/python` (on Windows `~/.cache/lecture-video/venv/Scripts/python.exe`; run every command in Git Bash). Put each lecture in its own project folder in the working directory, holding `script.txt`, `slides.js` and `project.json`. The `example` folder has a small working set: read its `script.txt` and `project.json` first, then the scenes of its `slides.js` that look like what you need.

## Steps

1. **Read the source fully.** Read the text, then render the pages that hold diagrams, plots or equations and look at them (`pdftoppm -r 60 -png`, then a contact sheet). Text extraction loses figures and formulas.
2. **Set up:** `bash S/setup.sh`. It gets the voice model from npm (about 90 MB). If a download is refused, say so. Do not switch to a robotic voice without telling the user.
3. **Write `script.txt`** (rules below), about 140 spoken words per minute. Default to one scene per idea and 15 to 25 minutes for a 20 to 25 page chapter, unless the user gives a length.
4. **Check pronunciation:** `PY S/lecture.py phonemes DIR`. Read the phonetic lines and fix wrong words now, because recording is slow.
5. **Record in the background** with two workers: `PY S/lecture.py voice DIR 0 2` and `... 1 2`. It takes roughly two thirds of the lecture's length on two cores. Draw the slides meanwhile.
6. **Write `slides.js`**, then `node S/render.mjs check DIR`. Fix every error and each warning that is a real problem, then look at the stills in `build/chk` yourself. The check does not see lines crossing text or misplaced rings and underlines.
7. **Timing, film, join:** `PY S/lecture.py timeline DIR`, then `node S/render.mjs film DIR 0 2` and `... 1 2` in the background, then `PY S/lecture.py assemble DIR`. It must print OK.
8. **Look at about 20 frames** of the finished file (`-ss` before `-i`), including moments halfway through a scene, then send the MP4.

Do not end the reply while background work runs: wait for it with a foreground loop that ends on "done". Quiet ffmpeg filters such as `ebur128` print one line per frame, so pipe them through `tail`.

**To change a finished lecture:** edit the script or slides and run voice, timeline, film and assemble again. Only changed lines are recorded and only changed scenes are filmed.

## script.txt

```
# sceneid | Chapter name
[show b1; hl b1; pt b1] One to four sentences spoken while these appear.
[hl; pt off; show ink1; pause 2] Pause the video and think about it.
```

- One line is one recording. Its cues fire as it starts, so begin a new line whenever something new should appear. Keep a line under about 60 words, and over 5 so that it does not sound clipped.
- `show a,b` reveals elements. `hl a,b` fills boxes as the active ones, and `hl` alone clears that. `pt a` moves the pointer, and `pt off` hides it. `pause 2` adds seconds of silence after the line, for "try it yourself" moments. Separate cues with `;`.
- `{spoken|caption}` gives different words to the voice and the captions: `{S N R|SNR}`, `{C equals B over two|C = B/2}`.
- `{/phonemes/|caption}` sets a pronunciation in IPA: `{/hɛlˈaʊi/|Helaoui}`. Common faults: surnames, the letter "a" as a label, and words said two ways (use, increase, separate, live, read, estimate).
- Spell out symbols, units and formulas the way a person says them.

**Sound like a lecturer.** Say why a block exists before what it does. Use everyday comparisons, small asides, a question to the student now and then, warnings about common mistakes, and a recap with one thing to try. Do not read the slides aloud. Follow the user's punctuation preferences on slides and in captions too.

## slides.js

`CHAIN=[...]` names the steps of a "where are we" strip shown at the top right. Leave it empty if the topic has no such chain. Each scene is `D.sceneid=['Title', chainIndex or -1, ()=>{ ...draw... }]`. A title fits in about 1150 px beside the strip, roughly 42 characters.

The frame is 1920 x 1080. Keep content between x 70 and 1860 and y 200 and 930, so that captions do not cover it. The first argument is always the id that cues use. Several elements can share one id. An id that is never shown, or a cue with no element, is an error.

| Call | Draws |
|---|---|
| `g.p(id,x,y,html,{s,b,f,a,w,c})` | Text: size, weight, colour, align, wrap width. `c:'m'` is the maths font, with `<i>`, `<sub>`, `<sup>` |
| `g.ink(id,x,y,text,{s,r})` | Red handwriting that writes itself; `r` tilts it |
| `g.box(id,x,y,w,h,label,{s,tri})` | Block with a label, or a triangle; works with `hl` |
| `g.arr(id,[[x,y],...],{c,w})` | Arrow through points |
| `g.path(id,d,{c,w,d,dash})` | A line that draws itself over `d` seconds |
| `fn(f,x0,x1,n)` | Path data for a curve; `f(x,u)` returns the y pixel, with u from 0 to 1 |
| `g.fill(id,d,{f,c,w})` | Filled shape |
| `g.ring(id,x,y,w,h)`, `g.under(id,x,y,w)` | Hand-drawn circle and underline |
| `g.stage(id,x,y,w,h,label,labelY,labelX)` | Dashed group box, kept behind the blocks |

Colours: `BL` blue (main), `GN` green (second item), `INK` red (pen only), `GR` grey (secondary), `TX` text. `gs()` is repeatable random noise. Set `A.id=[x,y]` to choose where the pointer lands.

Redraw the source's diagrams rather than pasting page images. Plot real functions and draw comparisons to scale. Use body text of 30 px or more. Show little text: the voice carries the explanation.

## project.json

`title`, `output` (file name), `voice`, `speed` (0.97 is a calm lecture pace) and `caption_replace` (spelling changes for captions). Voices: `am_michael` (default), `am_fenrir`, `af_heart`, `af_bella`, `bm_george`, `bf_emma`. The first letter is the accent (a American, b British) and the second is f or m. English only.

## Accuracy and honesty

- Solve any unanswered example in the source, compute the results with code, and show the steps.
- If the source is loose or wrong, explain it correctly in the lecture and tell the user where you departed from it.
- If the outline lists topics that the pages do not cover, do not invent them. Say so in the recap and in your reply.
- Credit the source's author on the title slide as "Based on", and state there that the voice is computer generated. Never let the narrator claim to be the real professor, never clone a real person's voice, and leave out university logos.
- You cannot hear the result. Tell the user that pronunciation was checked from phonetic text, and list what you added beyond the source.
