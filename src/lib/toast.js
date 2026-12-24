// One short message at a time, shown by <Toaster>.
let show = () => {};
export const onToast = (fn) => {
  show = fn;
  return () => {
    show = () => {};
  };
};
export const toast = (message) => show(message);
