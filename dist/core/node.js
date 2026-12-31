// For tests and tools on a computer.
import { UniffiInternalError } from '@ubjs/core';
import core from '../node/mindoodb_rn.js';
core.initialize();
export * from '../node/mindoodb_rn.js';
/** Whether `addFile` reads a `Blob` by itself. */
export const takesBlobs = false;
/** A mistake in MindooDB. */
export const isPanic = (e) => e instanceof UniffiInternalError.RustPanic;
