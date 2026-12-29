// Werkdraad: zoekt tekens in het camerabeeld, zodat het scherm zelf vloeiend blijft.
'use strict';
importScripts('oog.js');
let boek = null;
onmessage = e => {
  const m = e.data; if (m.zegels) { boek = Oog.maakBoek(m.zegels); return; }
  let z = []; try { z = Oog.zoek(Oog.grijs(new Uint8ClampedArray(m.buf), m.w * m.h), m.w, m.h, boek, m.st); } catch (f) { }
  postMessage({ nr: m.nr, z, buf: m.buf }, [m.buf]);
};
