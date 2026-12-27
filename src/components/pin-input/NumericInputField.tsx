import { PinInput, type PinInputProps, type PinInputSize, type PinInputStatus } from './PinInput';

/** @deprecated Renamed to `PinInputSize`; goes in 0.10.0. */
export type NumericInputFieldSize = PinInputSize;
/** @deprecated Renamed to `PinInputStatus`; goes in 0.10.0. */
export type NumericInputFieldStatus = PinInputStatus;
/** @deprecated Renamed to `PinInputProps`; goes in 0.10.0. */
export type NumericInputFieldProps = PinInputProps;

// The library builds without Node types; bundlers replace `process.env.NODE_ENV`.
declare const process: { env: { NODE_ENV?: string } } | undefined;

let warned = false;

/**
 * The old name of Pin Input (Godwin 2026-12-27: beside Number Input it read as a field for any number).
 * @deprecated Use `PinInput`, with the same props. Goes in 0.10.0.
 */
export function NumericInputField(props: PinInputProps) {
  if (!warned && typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
    warned = true;
    console.warn('bland-ui: `NumericInputField` is now `PinInput`, with the same props. The old name goes in 0.10.0.');
  }
  return <PinInput {...props} />;
}
