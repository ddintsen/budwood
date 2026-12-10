#!/usr/bin/env bash
# The film's music is a ready-made piece, not a generated score: "Daybreak" by Kevin MacLeod
# (incompetech.com), Creative Commons Attribution 4.0; the credit is MUSIC.txt beside this file.
# Download https://incompetech.com/music/royalty-free/mp3-royaltyfree/Daybreak.mp3, then
#   bash scripts/film/bed.sh <Daybreak.mp3> <work folder> [seconds=150]
# writes <work>/music.wav, which assemble.mjs lays under the voice. The piece is a quiet solo whose
# middle is louder than its start; a light 2:1 levelling keeps it one soft bed for the whole film.
set -euo pipefail
ffmpeg -y -loglevel error -i "$1" -af "atrim=0:${3:-150},acompressor=threshold=-40dB:ratio=2:attack=120:release=1500" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$2/music.wav"
ffmpeg -hide_banner -i "$2/music.wav" -af volumedetect -vn -f null - 2>&1 | awk '/mean_volume|max_volume/{print "music.wav " $(NF-2) " " $(NF-1) " " $NF}'
