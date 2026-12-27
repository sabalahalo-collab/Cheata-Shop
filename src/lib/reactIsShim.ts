const REACT_FRAGMENT_TYPE = Symbol.for('react.fragment');
const REACT_ELEMENT_TYPE = Symbol.for('react.transitional.element');
const REACT_LEGACY_ELEMENT_TYPE = Symbol.for('react.element');
const REACT_PORTAL_TYPE = Symbol.for('react.portal');
const REACT_MEMO_TYPE = Symbol.for('react.memo');
const REACT_FORWARD_REF_TYPE = Symbol.for('react.forward_ref');
const REACT_SUSPENSE_TYPE = Symbol.for('react.suspense');
const REACT_LAZY_TYPE = Symbol.for('react.lazy');

function typeOf(object: unknown): symbol | undefined {
  if (typeof object === 'object' && object !== null && '$$typeof' in object) {
    const val = (object as { $$typeof?: unknown }).$$typeof;
    if (typeof val === 'symbol') return val;
  }
  return undefined;
}

export function isFragment(object: unknown): boolean {
  return typeOf(object) === REACT_FRAGMENT_TYPE;
}

export function isElement(object: unknown): boolean {
  const t = typeOf(object);
  return t === REACT_ELEMENT_TYPE || t === REACT_LEGACY_ELEMENT_TYPE;
}

export function isPortal(object: unknown): boolean {
  return typeOf(object) === REACT_PORTAL_TYPE;
}

export function isMemo(object: unknown): boolean {
  return typeOf(object) === REACT_MEMO_TYPE;
}

export function isForwardRef(object: unknown): boolean {
  return typeOf(object) === REACT_FORWARD_REF_TYPE;
}

export function isSuspense(object: unknown): boolean {
  return typeOf(object) === REACT_SUSPENSE_TYPE;
}

export function isLazy(object: unknown): boolean {
  return typeOf(object) === REACT_LAZY_TYPE;
}

export const Fragment = REACT_FRAGMENT_TYPE;

export default {
  isFragment,
  isElement,
  isPortal,
  isMemo,
  isForwardRef,
  isSuspense,
  isLazy,
  Fragment,
};
