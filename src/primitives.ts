import { BydecType, BydecError } from "./core";

interface NumberConfig<T extends number | bigint> {
    bytes: number,
    min: T,
    max: T,
    integer: boolean,

    validate?: (v: T) => void,
    read: (view: DataView, offset: number) => T,
    write: (view: DataView, offset: number, v: T) => void,
}

export class BydecNumber<T extends number | bigint> extends BydecType<T> {
    constructor(
        private cfg: NumberConfig<T>
    ) {
        super();
    }

    protected _decode(view: DataView, _buf: Uint8Array, offset: number) {
        // Confirms if there are enough bytes left in the buffer
        if (offset + this.cfg.bytes > view.byteLength) {
            throw new BydecError(`Unexpected EOF: needed ${this.cfg.bytes} bytes at offset ${offset}`);
        }

        const decoded = this.cfg.read(view, offset);
        this.cfg.validate?.(decoded);

        return {
            v: decoded,
            bytesRead: this.cfg.bytes,
        };
    }

    protected _encode(v: T): Uint8Array {
        // Validates extra checks
        this.cfg.validate?.(v);

        if (v < this.cfg.min || v > this.cfg.max) {
            throw new BydecError(`Value ${v} is out of range [${this.cfg.min}, ${this.cfg.max}]`);
        }

        if (this.cfg.integer && !Number.isInteger(v)) {
            throw new BydecError(`Value ${v} is not an integer`);
        }

        const buf = new Uint8Array(this.cfg.bytes);
        const view = new DataView(buf.buffer);
        this.cfg.write(view, 0, v);
        return buf;
    }

    // Checks for any number types
    min(min: T, msg = `Minimum value is ${min}`): this {
        return this.refine({
            fn: (v: T) => v >= min,
            msg
        });
    }

    max(min: T, msg = `Maximum value is ${min}`): this {
        return this.refine({
            fn: (v: T) => v <= min,
            msg
        });
    }

    greater(x: T, msg = `Must be greater than ${x}`): this {
        return this.refine({
            fn: (v: T) => v > x,
            msg
        });
    }

    less(x: T, msg = `Must be less than ${x}`): this {
        return this.refine({
            fn: (v: T) => v < x,
            msg
        });              
    }
}

function uintX<T extends number | bigint>(
    bytes: number,
    read: (view: DataView, offset: number) => T,
    write: (view: DataView, offset: number, v: T) => void,
): BydecNumber<T> {
    const bits = bytes * 8;

    return new BydecNumber<T>({
        bytes,
        min: 0 as T,
        max: (2 as T ** bits as T) - 1 as T,
        integer: true,

        read,
        write
    });
}

export function uint8(): BydecNumber<number> {
    return uintX<number>(
        1,
        (view, offset) => view.getUint8(offset),
        (view, offset, v) => view.setUint8(offset, v)
    );
}


export function uint16(littleEndian?: boolean): BydecNumber<number> {
    return uintX<number>(
        2,
        (view, offset) => view.getUint16(offset, littleEndian),
        (view, offset, v) => view.setUint16(offset, v, littleEndian)
    );
}


export function uint32(littleEndian?: boolean): BydecNumber<number> {
    return uintX<number>(
        4,
        (view, offset) => view.getUint32(offset, littleEndian),
        (view, offset, v) => view.setUint32(offset, v, littleEndian)
    );
}


export function uint64(littleEndian?: boolean): BydecNumber<bigint> {
    return uintX<bigint>(
        8,
        (view, offset) => view.getBigUint64(offset, littleEndian),
        (view, offset, v) => view.setBigUint64(offset, v, littleEndian)
    );
}


function intX<T extends number | bigint>(
    bytes: number,
    read: (view: DataView, offset: number) => T,
    write: (view: DataView, offset: number, v: T) => void,
): BydecNumber<T> {
    const bits = bytes * 8;
    
    return new BydecNumber<T>({
        bytes,
        min: (2 as T ** (bits - 1) as T) * -1 as T,
        max: (2 as T ** (bits - 1) as T) - 1 as T,
        integer: true,

        read,
        write
    });
}

export function int8(): BydecNumber<number> {
    return intX<number>(
        1,
        (view, offset) => view.getInt8(offset),
        (view, offset, v) => view.setInt8(offset, v)
    );
}


export function int16(littleEndian?: boolean): BydecNumber<number> {
    return intX<number>(
        2,
        (view, offset) => view.getInt16(offset, littleEndian),
        (view, offset, v) => view.setInt16(offset, v, littleEndian)
    );
}


export function int32(littleEndian?: boolean): BydecNumber<number> {
    return intX<number>(
        4,
        (view, offset) => view.getInt32(offset, littleEndian),
        (view, offset, v) => view.setInt32(offset, v, littleEndian)
    );
}


export function int64(littleEndian?: boolean): BydecNumber<bigint> {
    return intX<bigint>(
        8,
        (view, offset) => view.getBigInt64(offset, littleEndian),
        (view, offset, v) => view.setBigInt64(offset, v, littleEndian)
    );
}
