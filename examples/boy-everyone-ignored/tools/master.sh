#!/usr/bin/env bash
# Two-pass loudness normalisation of the mix to -14 LUFS / -1.5 dBTP (social delivery).
set -euo pipefail
cd "$(dirname "$0")/../assets/audio"
J=$(ffmpeg -hide_banner -nostats -i mix_preview.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
read -r a b c d e <<< "$(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")"
ffmpeg -y -hide_banner -loglevel error -i mix_preview.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$a:measured_TP=$b:measured_LRA=$c:measured_thresh=$d:offset=$e:linear=true,aresample=48000" -c:a pcm_s16le mix.wav
