# Screenshots for quest controls

Use a UI capture when a menu choice, input sequence or counter resolves something a location photo cannot. Keep the walkthrough complete without it. Keep location evidence in `guide-scenes.mjs`, which requires a HUD-free view and a verified landmark.

1. In a render session on the catalog build, use `lab capture-screen <shot>` with the game UI visible. Check the original frame and the events surrounding the interaction. Avoid notifications, spoilers, overlapping prompts and misleading counts. Record what worked in the active guide change.
2. Keep the complete reviewed list in `artifacts/<build>/guide-interfaces.json`. This is a private JSON array. Use the run directory name, shot basename and SHA-256 from the adjacent keep event. Use a quest slug and the corresponding quest key for `task` or `approach`, the stop's stage key for a named stop, or the subject for `board`. Rectangles use source pixels in left, top, width, height order. The optional mobile rectangle crops the same original, never a resized derivative.
3. Run `node tools/runtime/guide-interfaces.mjs artifacts/<build>` in the development shell, then build the preview with that catalog. Inspect the result on a phone and desktop. Check that the selected controls are readable and that activating the image opens the wider crop. The tool checks origin, integrity, bounds and guide identity. A reviewer must still verify that the actual controls match the step.
4. To withdraw a figure, remove its entry and rerun the tool. Use an empty array to withdraw the whole selection. The asset build excludes superseded UI files. Keep the input list, render index, game images and run logs outside Git.

An invented selection looks like this. Replace every field using reviewed evidence.

```json
[
  {
    "run": "example-render",
    "shot": "choice",
    "sha256": "<digest from keep>",
    "slug": "a-lost-bell",
    "step": "task",
    "stage": "<quest key>",
    "crop": [150, 100, 1200, 620],
    "mobile": [155, 110, 340, 530],
    "alt": "Bell selected in the upper slot.",
    "caption": "Use the upper slot for the bell."
  }
]
```
