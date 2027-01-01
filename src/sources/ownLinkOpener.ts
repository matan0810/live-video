/** What a button that leads to the window of a link of one's own needs to know. */
export interface OwnLinkOpener {
  /** There is one already: it is changed, not added. */
  isSet: boolean;
  open: () => void;
}
