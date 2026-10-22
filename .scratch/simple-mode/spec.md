Status: ready-for-agent

# Простой режим

## Problem Statement

Панель показывает сразу все параметры глаза: анатомию хрусталика, аберрации, спектр, длину оси. Человеку, который хочет поставить миопию, очки и возраст, эта панель слишком длинная. Простого входа нет, полный список всегда открыт.

## Solution

По умолчанию панель короткая: только параметры, которыми зрение описывают в обиходе, плюс сцена и примеры. Сверху справа переключатель «Сложно». Пока он выключен, действует простой режим. Включённый сложный режим показывает панель целиком и запоминается в браузере.

Спрятанный параметр не сбрасывается и не выключается. Он остаётся у глаза и по-прежнему собирает картинку. Переключение режима само по себе картинку не меняет.

## User Stories

1. As a person opening the instrument for the first time, I want Простой режим, so that I see only the everyday parameters.
2. As a person opening the instrument for the first time, I want no stored choice yet, so that the short panel is the default rather than a remembered Сложный режим.
3. As a person who has never set the switch, I want the label «Сложно» to show the switch off, so that I can tell the full panel is available but not active.
4. As a person reading English, I want that same switch to read “Advanced”, so that the locale still covers the new control.
5. As a person scanning the page, I want the switch at the top right of the header, so that the mode is not buried in the parameter list.
6. As a person comparing the header numbers, I want Остаток, Глаз, Стрель and Волна to stay visible in both modes, so that the result of the eye does not disappear with the extra parameters.
7. As a person looking at the picture, I want the pupil, wavefront and spread insets to stay visible in both modes, so that I still see how the eye forms the light.
8. As a person in Простой режим, I want the Сцена controls (photograph, chart, lights, grating, field of view, exposure, and drop), so that I can still choose what the eye looks at.
9. As a person in Простой режим, I want every Пример, including keratoconus, cataract and the diffraction limit, so that one button can still set an eye I do not have sliders for.
10. As a person in Простой режим, I want the pupil diameter, so that I can open or close the pupil without the decentre controls.
11. As a person in Простой режим, I want corneal cylinder and axis, so that I can set corneal astigmatism without the radius or the asphericity.
12. As a person in Простой режим, I want age, viewing distance and accommodation, so that I can see presbyopia and near focus without the axial length.
13. As a person in Простой режим, I want glasses sphere, cylinder and axis, so that I can correct the eye the way a prescription does.
14. As a person in Простой режим, I want the locale switch, so that Russian and English still both work on the short panel.
15. As a person in Простой режим, I want the disclaimer under the panel, so that the page still says this is a schematic and not a judgement about sight.
16. As a person in Простой режим, I do not want pupil decentre, so that a shift I did not ask for is not sitting in the short list.
17. As a person in Простой режим, I do not want corneal radius or asphericity, so that the front-surface anatomy stays in Сложный режим.
18. As a person in Простой режим, I do not want the crystalline-lens group at all, so that radii, thickness and index are not required to use the page.
19. As a person in Простой режим, I do not want axial length, anterior chamber, opacification or yellowing, so that those parameters stay on the eye without a slider.
20. As a person in Простой режим, I do not want the aberrations group, so that Zernike offsets are not part of the short list.
21. As a person in Простой режим, I do not want the spectrum group, so that wavelength and chromatic strength stay hidden.
22. As a person in Простой режим, I do not want the view group, so that flat-wavefront, inset toggles, logarithmic spread, and parameter download or upload stay in Сложный режим.
23. As a person in Простой режим, I want a group omitted entirely when none of its parameters remain, so that I do not see an empty «Хрусталик», «Аберрации», «Спектр» or «Вид».
24. As a person in Простой режим, I want the eye group’s lead hidden, so that I am not told about axial length while that parameter is hidden.
25. As a person in Простой режим, I want the pupil and cornea leads kept, so that the text I still see describes the diameter and the cylinder that remain.
26. As a person in Простой режим, I want the remaining groups in their present order, so that the short panel is the full panel with rows removed, not a rearranged one.
27. As a person turning «Сложно» on, I want every parameter that exists today, so that the full panel returns, including the groups the short panel omitted.
28. As a person turning «Сложно» on, I want the switch to stay at the top right, so that I can go back without hunting through the long panel.
29. As a person turning «Сложно» off again, I want the short panel back, so that the mode is a single switch and not a one-way door.
30. As a person who set a hidden parameter in Сложный режим, I want that value kept when I return to Простой режим, so that hiding a slider does not reset the eye.
31. As a person who set coma, opacification or axial length and then hid those sliders, I want the picture to keep that optics, so that Простой режим is a shorter panel and not a different eye.
32. As a person toggling the switch with no other change, I want the picture and the readout numbers to stay the same, so that the mode itself is not an optical parameter.
33. As a person who presses the Пример «Миопия» in Простой режим, I want the picture to become myopic, so that the example can change the hidden axial length and still be visible in the result.
34. As a person who presses «Кератоконус» or «Катаракта» in Простой режим, I want those hidden parameters to take effect, so that the example is not mute just because its sliders are hidden.
35. As a person who then turns «Сложно» on after such an example, I want the sliders to show the values the example wrote, so that the full panel explains the picture I already see.
36. As a person who turns «Сложно» on, reloads the page, I want Сложный режим still on, so that the choice survives the way the locale does.
37. As a person who turns the switch off and reloads, I want Простой режим, so that a remembered off state is the short panel.
38. As a person whose stored choice is missing or not a known value, I want Простой режим, so that a bad storage entry cannot open the long panel by accident.
39. As a person who changes language, I want the mode to stay as it was, so that locale and mode are separate memories.
40. As a person who imports a parameter file in Сложный режим, I want hidden values from that file to survive a later switch to Простой режим, so that a saved eye is not stripped by the short panel.
41. As a person who downloads parameters, I want the file to describe the eye and not the panel mode, so that a parameter file remains an eye.
42. As a person on a narrow window, I want the switch to remain reachable at the top of the page, so that the header can stack without losing the mode.
43. As a person using a keyboard, I want the switch to be a real control with an accessible name, so that «Сложно» or “Advanced” is announced and the on state is clear.
44. As a person who only uses Простой режим, I want the optics, the photograph convolution and the existing examples to behave as they do today, so that the short panel does not retune the eye.

## Implementation Decisions

- Простой режим and Сложный режим are a panel mode. They are not parameters of the eye. The eye state that examples, import and export already use does not grow a mode field.
- The mode is read once, before the first paint, the same way the locale is read. Missing or unrecognised storage means Простой режим. Turning the switch writes the choice immediately.
- Visibility is one pure function of the mode over the existing catalogue of groups and parameters. The panel builder drops hidden rows. It does not keep a second copy of the catalogue and it does not branch the optics.
- A group with no visible parameters is not rendered. A group lead is rendered only when it still describes a visible parameter. The eye lead describes axial length, so it is hidden in Простой режим. The pupil lead and the cornea lead stay.
- Parameters visible in Простой режим: pupil diameter; corneal cylinder and axis; age, viewing distance and accommodation; glasses sphere, cylinder and axis. Сцена and every Пример stay. Everything else in the catalogue is hidden, including parameter download and upload, which live with the view group.
- Сложный режим is the catalogue as it stands, with nothing removed.
- The switch sits at the right end of the header. Its accessible name is «Сложно» in Russian and “Advanced” in English. On means Сложный режим. Both strings live in the existing message table.
- Switching the mode does not write eye parameters, does not recompute a different eye, and does not clear the picture except for the ordinary redraw that already follows any unchanged state.
- Storage for the mode uses a different key from the locale.

## Testing Decisions

- A good test checks the visible set, which is the external behaviour of the mode. It does not check markup, classes, storage keys or pixels.
- One seam: the pure function from mode to the groups and parameters that remain. Простой режим must return exactly the set in the implementation decisions, in catalogue order. Сложный режим must return the full catalogue.
- The optics verification script is the prior art: a node check of behaviour, with no browser. This test matches that shape and does not extend it into refraction, convolution or a rendered page.
- Persistence, header placement and the accessible name are specified above and are not part of this seam.

## Out of Scope

- Resetting or ignoring hidden parameters while the short panel is on.
- Changing refraction, accommodation, convolution, resolution or examples.
- A third mode, a per-group disclosure memory, or editing which rows are “simple” from the page.
- Vertex distance, lids, lashes, or new parameters.
- Putting the mode into an exported parameter file.
- Publishing the spec anywhere except this tracker file.

## Further Notes

- The words Параметр, Простой режим, Сложный режим, Сцена and Пример are the glossary in `CONTEXT.md`. The spec does not use the avoided synonyms.
- No ADR. The choice is easy to reverse: it only filters the panel.
- «Миопия» continues to work in Простой режим because the hidden axial length still belongs to the eye. That is why hidden parameters are kept rather than clamped.
