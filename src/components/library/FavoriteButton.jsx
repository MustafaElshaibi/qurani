import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiHeart, PiHeartFill } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { selectIsFavorite, trackToggled } from "../../store/librarySlice";
import { IconButton } from "../ui/Button";

const FavoriteButton = ({ track, className = "" }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const [pressed, setPressed] = useState(false); // saved hearts stay still when a page opens
  const on = useSelector((s) => selectIsFavorite(s, track.id));
  return (
    <IconButton
      label={t(on ? "removeFavorite" : "addFavorite")}
      aria-pressed={on}
      onClick={() => {
        setPressed(true);
        dispatch(trackToggled({ track }));
      }}
      className={`${on ? "text-danger" : "text-muted"} ${className}`}
    >
      {on ? <PiHeartFill className={pressed ? "heart-in" : ""} /> : <PiHeart />}
    </IconButton>
  );
};
export default FavoriteButton;
