// Registro de todas as criaturas desenhadas por código. Cada entrada: { u, caixa:[x0,y0,x1,y1], chao, somb, rim, ritmo, d(p,a,o) }.
import { CRIATURAS_A } from './criaturas_a.js';
import { CRIATURAS_B } from './criaturas_b.js';
import { CRIATURAS_C } from './criaturas_c.js';
import { CHEFES_ARTE } from './criaturas_chefes.js';
export const CRIATURAS = { ...CRIATURAS_A, ...CRIATURAS_B, ...CRIATURAS_C, ...CHEFES_ARTE };
