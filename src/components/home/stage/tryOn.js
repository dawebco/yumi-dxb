// Lets any link on the page send visitors to the fitting room with a rail in
// hand: tryOn("coord") or tryOn("kaftan").
export const TRY_EVENT = "yumi:try";

export function tryOn(rail) {
  window.dispatchEvent(new CustomEvent(TRY_EVENT, { detail: { rail } }));
}
