import { describe, it, expect } from "vitest";
import { b } from "../src";

// Minimal Uint8 class for testing
class DummyUint8 extends b.BydecType<number> {
    protected _decode(view: DataView, buf: Uint8Array, offset: number) {
        return { v: view.getUint8(offset), bytesRead: 1 };
    }

    protected _encode(v: number): Uint8Array {
        return new Uint8Array([v]);
    }
}

// Minimal Uint32 class for testing raw checks
class DummyUint32 extends b.BydecType<number> {
    protected _decode(view: DataView, _buf: Uint8Array, offset: number) {
        return { v: view.getUint32(offset), bytesRead: 4 };
    }

    protected _encode(v: number): Uint8Array {
        const buf = new Uint8Array(4);
        new DataView(buf.buffer).setUint32(0, v);

        return buf;
    }
}

describe("Bydec Core", () => {
    describe("Basic Encode/Decode", () => {
        it("encodes and decodes valid values", () => {
            const schema = new DummyUint8();

            const encoded = schema.encode(123);
            expect(encoded).toEqual(new Uint8Array([123]));

            const decoded = schema.decode(encoded);
            expect(decoded).toEqual({ v: 123, bytesRead: 1});
        });

        it("respects decode offset and sliced Uint8Arrays", () => {
            const schema = new DummyUint8();

            const buf = new Uint8Array([10, 20, 30, 40, 50]);
            const slice = buf.subarray(1, 4);

            const decoded = schema.decode(slice, 1);
            expect(decoded).toEqual({ v: 30, bytesRead: 1 });
        });
    });

    describe("Checks", () => {
        it("keeps schemas immutable when chaining .refine()", () => {
            const uint8 = new DummyUint8();
            const evenUint8 = uint8.refine({
                fn: (v) => v % 2 === 0,
                msg: "Must be even"
            });

            expect(() => uint8.encode(3)).not.toThrow();

            expect(() => evenUint8.encode(3)).toThrow(b.BydecError);
            expect(() => evenUint8.encode(3)).toThrow("Must be even");
        });

        it("runs chained checks in the exact order", () => {
            const schema = new DummyUint8()
                .refine({
                    fn: (v) => v >= 10,
                    msg: "Too small"
                })
                .refine({
                    fn: (v) => v % 2 == 0,
                    msg: "Must be even"
                });

            expect(() => schema.encode(3)).toThrow("Too small");
            expect(() => schema.encode(11)).toThrow("Must be even");

            expect(() => schema.encode(16)).not.toThrow();
        });

        it("enforces checks during decode", () => {
            const schema = new DummyUint8().refine({
                fn: (v) => v % 2 == 0,
                msg: "Must be even"
            });

            const badData = new Uint8Array([5]);
            expect(() => schema.decode(badData)).toThrow(b.BydecError);
            expect(() => schema.decode(badData)).toThrow("Must be even");
        });
    });

    describe("Raw Checks", () => {
        it("keeps schemas immutable when chaining .refineRaw()", () => {
            const uint32 = new DummyUint32();
            const checksum32 = uint32.refineRaw({
                fn: (v) => v[0] + v[1] + v[2] + v[3] == 64,
                msg: "Bytes must add to 64"
            });

            expect(() => checksum32.encode(0x10101010)).not.toThrow();

            expect(() => checksum32.encode(0x00000000)).toThrow(b.BydecError);
            expect(() => checksum32.encode(0x00000000)).toThrow("Bytes must add to 64");
        });

        it("runs chained checks in the exact order", () => {
            const schema = new DummyUint32()
                .refineRaw({
                    fn: (v) => v[0] + v[1] + v[2] + v[3] == 64,
                    msg: "Bytes must add to 64"
                })
                .refineRaw({
                    fn: (v) => v[0] == 0x10,
                    msg: "Byte 0 must be 0x10"
                });

            expect(() => schema.encode(0x00000000)).toThrow("Bytes must add to 64");
            expect(() => schema.encode(0x20001010)).toThrow("Byte 0 must be 0x10");

            expect(() => schema.encode(0x10101010)).not.toThrow();
        });

        it("enforces checks during decode", () => {
            const schema = new DummyUint32().refineRaw({
                fn: (v) => v[0] + v[1] + v[2] + v[3] == 64,
                msg: "Bytes must add to 64"
            })

            const badData = new Uint8Array([0x00000000]);
            expect(() => schema.decode(badData)).toThrow(b.BydecError);
            expect(() => schema.decode(badData)).toThrow("Bytes must add to 64");
        });
    });

    describe("Miscellaneous", () => {
        it("properly sets BydecError data", () => {
            const err = new b.BydecError("Bad data");
            expect(err).toBeInstanceOf(Error);
            expect(err).toBeInstanceOf(b.BydecError);
            expect(err.name).toBe("BydecError");
        });

        it("infers the TypeScript type correctly", () => {
            const schema = new DummyUint8();
            type Inferred = b.infer<typeof schema>;

            const val: Inferred = 123;
            expect(typeof val).toBe("number");
        });
    })
})