import { createContext, useContext } from "react";

// showNotice(message, type) shows a short message at the bottom of the screen.
// type is "success" (default) or "error".
export const NoticeContext = createContext({ showNotice: () => {} });

export const useNotice = () => useContext(NoticeContext);
