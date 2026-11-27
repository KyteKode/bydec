import { BydecType, BydecError, type infer as BydecInfer } from "./core";

export const b = {
    BydecType,
    BydecError
}

export namespace b {
    export type infer<S extends BydecType<any>> = BydecInfer<S>;
}

export { BydecType, BydecError } from "./core";
export type { Check, infer } from "./core";