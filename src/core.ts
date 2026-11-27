export interface Check<T> {
    fn: (v: T) => boolean
    msg: string,
}

export class BydecError extends Error {
    constructor(msg: string) {
        super(msg);
        this.name = new.target.name;
    }
}

export abstract class BydecType<T> {
    readonly _type!: T;
    private checks: Check<T>[] = [];

    protected abstract _decode(
        view: DataView,
        buf: Uint8Array,
        offset: number
    ): {
        v: T,
        bytesRead: number
    };

    protected abstract _encode(v: T): Uint8Array;

    protected runChecks(data: T) {
        for (const check of this.checks) {
            if (!check.fn(data)) {
                throw new BydecError(check.msg);
            }
        }
    }

    refine(fn: (v: T) => boolean, msg: string): this {
        const clone = Object.assign(
            Object.create(Object.getPrototypeOf(this)),
            this
        );
        clone.checks = [...this.checks, { fn, msg }];

        return clone;
    }

    decode(
        buf: Uint8Array,
        offset?: number
    ): { v: T, bytesRead: number } {
        const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
        const data = this._decode(view, buf, offset ?? 0);

        this.runChecks(data.v);
        return data;
    }

    encode(v: T): Uint8Array {
        this.runChecks(v);
        return this._encode(v);
    }
}

export type infer<S extends BydecType<any>> = S["_type"];