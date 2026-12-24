// Saves the recording as a file named after the reciter and surah.
export const downloadTrack = async (track) => {
  const name = `${track.reciter.name} - ${String(track.number).padStart(3, "0")} ${track.name}.mp3`;
  const res = await fetch(track.url);
  if (!res.ok) throw new Error(`download ${res.status}`);
  const href = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
};
