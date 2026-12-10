"""Speaks the story film's words (narration.json), one sound file per scene, and writes how long each lasts.

    python scripts/film/voice.py <out folder>

The voice is one of Microsoft's neural voices, asked for through the edge-tts package (the read-aloud service of the
Edge browser). The film keeps picture and sound apart, so another voice, or a person's own, can take its place.
"""
import asyncio, json, subprocess, sys
from pathlib import Path

import edge_tts

here = Path(__file__).parent
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
plan = json.loads((here / "narration.json").read_text(encoding="utf-8"))


async def speak(scene):
    file = out / f"{scene['id']}.mp3"
    cues = []
    with open(file, "wb") as sound:
        # the service says where each sentence starts and how long it lasts (in units of 100 ns): the captions use that
        async for chunk in edge_tts.Communicate(scene["say"], plan["voice"], rate=plan["rate"], boundary="SentenceBoundary").stream():
            if chunk["type"] == "audio":
                sound.write(chunk["data"])
            elif chunk["type"] == "SentenceBoundary":
                cues.append({"start": round(chunk["offset"] / 1e7, 3), "end": round((chunk["offset"] + chunk["duration"]) / 1e7, 3), "text": chunk["text"]})
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(file)], capture_output=True, text=True)
    return {"id": scene["id"], "say": scene["say"], "seconds": round(float(probe.stdout.strip()), 3), "cues": cues}


async def main():
    lengths = [await speak(s) for s in plan["scenes"]]
    (out / "lengths.json").write_text(json.dumps(lengths, indent=2), encoding="utf-8")
    for l in lengths:
        print(f"{l['id']}: {l['seconds']} s")
    print(f"total {round(sum(l['seconds'] for l in lengths), 1)} s")


asyncio.run(main())
