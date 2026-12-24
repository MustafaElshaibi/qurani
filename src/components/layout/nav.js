import { PiBookOpen, PiBookmarksSimple, PiBroadcast, PiHouse, PiMicrophoneStage } from "react-icons/pi";

export const nav = [
  { to: "/", key: "home", Icon: PiHouse, end: true },
  { to: "/chapters", key: "surahs", Icon: PiBookOpen, also: "/surah" },
  { to: "/reciters", key: "reciters", Icon: PiMicrophoneStage, also: "/reciter/" },
  { to: "/library", key: "library", Icon: PiBookmarksSimple },
  { to: "/live", key: "live", Icon: PiBroadcast },
];
