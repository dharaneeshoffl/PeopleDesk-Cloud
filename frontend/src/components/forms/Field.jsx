
import { useId } from "react";

export default function Field({
  label,
  name,
  type = "text",
  value,
  onChange,
  options,
  required = false,
  placeholder,
  error,
  disabled = false,
  multiline = false,
  rows = 4,
  className = "",
  ...props
}) {
  const generatedId = useId();

  const id = props.id || `${name}-${generatedId}`;

  const inputClass = `
    input w-full
    ${error ? "border-rose-500" : ""}
    ${disabled ? "opacity-60 cursor-not-allowed" : ""}
    ${className}
  `;

  const commonProps = {
    ...props,
    id,
    name,
    value: value ?? "",
    onChange,
    required,
    disabled,
    className: inputClass,
    "aria-invalid": Boolean(error),
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-700"
        >
          {label}

          {required && (
            <span className="ml-1 text-rose-500">
              *
            </span>
          )}
        </label>
      )}

      {/* Select field */}
      {Array.isArray(options) ? (
        <select {...commonProps}>
          {!options.some(
            (option) =>
              typeof option === "object" &&
              option.value === ""
          ) && (
            <option value="">
              {placeholder || `Select ${label || name}`}
            </option>
          )}

          {options.map((option) => {
            const optionValue =
              typeof option === "object"
                ? option.value
                : option;

            const optionLabel =
              typeof option === "object"
                ? option.label
                : option;

            return (
              <option
                key={optionValue}
                value={optionValue}
              >
                {optionLabel}
              </option>
            );
          })}
        </select>
      ) : multiline || type === "textarea" ? (
        /* Textarea field */
        <textarea
          {...commonProps}
          rows={rows}
          placeholder={placeholder}
        />
      ) : (
        /* Normal input field */
        <input
          {...commonProps}
          type={type}
          placeholder={placeholder}
        />
      )}

      {error && (
        <p className="text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
