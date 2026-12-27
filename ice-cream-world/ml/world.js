// Stand-in for Madrid Libre's world.js: only the shared values that the borrowed modules read.
import * as T from 'three';
export const ll = (la, lo) => [(lo + 3.7038) * 84800, -(la - 40.4168) * 111200];
export const U = { uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uGr: { value: null }, uFac: { value: null }, uSunD: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Color() }, uAmb: { value: new T.Color() }, uGy: { value: 0 } };
