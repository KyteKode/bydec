// Type used for checks
// fn is the check, msg is the error message if it fails
export interface Check<T> {
    fn: (v: T) => boolean
    msg: string,
}

// Error type when failing checks
export class BydecError extends Error {
    constructor(msg: string) {
        super(msg);
        this.name = new.target.name;
    }
}

// All other types should extend this
export abstract class BydecType<T> {
    readonly _type!: T;                          // Property meant only for type safety with b.infer<>

    private rawChecks: Check<Uint8Array>[] = []; // Checks on the raw data
    private checks: Check<T>[] = [];             // Checks on the parsed data

    // Internal functionality for decoding
    protected abstract _decode(
        view: DataView,
        buf: Uint8Array,
        offset: number
    ): {
        v: T,
        bytesRead: number
    };

    // Internal functionality for encoding
    protected abstract _encode(v: T): Uint8Array;

    // Runs checks given in checks
    protected runChecks(data: T) {
        for (const check of this.checks) {
            if (!check.fn(data)) {
                throw new BydecError(check.msg);
            }
        }
    }

    // Runs checks given in rawChecks
    protected runRawChecks(data: Uint8Array) {
        for (const check of this.rawChecks) {
            if (!check.fn(data)) {
                throw new BydecError(check.msg);
            }
        }
    }

    // Adds a check to checks
    refine(check: Check<T>): this {
        const clone = Object.assign(
            Object.create(Object.getPrototypeOf(this)),
            this
        );
        clone.checks = [...this.checks, check];

        return clone;
    }

    // Adds a check to rawChecks
    refineRaw(check: Check<Uint8Array>): this {
        const clone = Object.assign(
            Object.create(Object.getPrototypeOf(this)),
            this
        );
        clone.rawChecks = [...this.rawChecks, check];

        return clone;
    }

    // Decodes and runs checks
    decode(
        buf: Uint8Array,
        offset?: number
    ): { v: T, bytesRead: number } {
        this.runRawChecks(buf);

        const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
        const data = this._decode(view, buf, offset ?? 0);

        this.runChecks(data.v);
        return data;
    }

    encode(v: T): Uint8Array {
        this.runChecks(v);

        const encoded = this._encode(v);
        this.runRawChecks(encoded);

        return encoded;
    }
}

// For type safety
export type infer<S extends BydecType<any>> = S["_type"];