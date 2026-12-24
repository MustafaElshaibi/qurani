import { PiBookOpen, PiBookmarksSimple, PiBroadcast, PiFlag, PiHouse, PiMicrophoneStage } from "react-icons/pi";

export const nav = [
  { to: "/", key: "home", Icon: PiHouse, end: true },
  { to: "/chapters", key: "surahs", Icon: PiBookOpen, also: "/surah" },
  { to: "/reciters", key: "reciters", Icon: PiMicrophoneStage, also: "/reciter/" },
  { to: "/library", key: "library", Icon: PiBookmarksSimple },
  { to: "/plan", key: "planShort", Icon: PiFlag },
  { to: "/live", key: "live", Icon: PiBroadcast, wide: true }, // on phones it is on the home page
];
