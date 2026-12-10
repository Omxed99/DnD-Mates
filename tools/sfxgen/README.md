# Spell sound generator

Offline sound design for the spell sounds in `sfx/spell/` (numpy + scipy, 48 kHz stereo).

```
python3 gen.py /tmp/wav            # all sounds
python3 gen.py /tmp/wav boom_fire  # one sound
for f in /tmp/wav/*.wav; do ffmpeg -y -i "$f" -c:a libmp3lame -q:a 4 ../../sfx/spell/$(basename "$f" .wav).mp3; done
```

Any file in `sfx/spell/` can be replaced by a recording with the same name; the table plays whatever is there
(cast → travel → impact, timed to the spell animation, panned by map position).
