import { BydecType, BydecError, type infer as BydecInfer } from "./core";

// This is here so you can use `export { b }`
export const b = {
    BydecType,
    BydecError
}

export namespace b {
    export type infer<S extends BydecType<any>> = BydecInfer<S>;
}

// This is here so you can use `export * as b`
export { BydecType, BydecError } from "./core";
export type { Check, infer } from "./core";