/* ================================================================== */
/* PEMERAN "SINYAL DI GENTENG" — gaya Hacker Gagal (drawRetro).        */
/* Raka & Pak Darto dipinjam dari Lele Sumur / Pohon Asam; tokoh fiktif. */
/* ================================================================== */
import { kerumunanWarga, type Warga } from "../../characters/warga";
export { RAKA, WARGA } from "../lele-sumur/cast";
export { DARTO } from "../pohon-asam/cast";

/** warga yang butuh sinyal (pembuka: "satu kampung butuh sinyal"), seed tetap */
export const KERUMUNAN: Warga[] = kerumunanWarga(6, 91, { lokasi: "kampung", pKostum: 0.3 });
