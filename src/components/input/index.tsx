"use client";

import Icon, { IconName } from "@/utils/icon";
import {
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  useState,
  ChangeEvent,
  ClipboardEvent,
  KeyboardEvent,
  useRef,
  ChangeEventHandler,
} from "react";
import style from "./input.module.css";

interface BaseInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value" | "defaultValue"
> {
  icon?: IconName;
  placeholder?: string;
  type?: string;
  label?: string;
  labelIcon?: IconName;
  error?: boolean;
  errorMessage?: string;
  textarea?: boolean;
  required?: boolean;
  loading?: boolean;
  maxLength?: number;
  email?: boolean;
  password?: boolean;
  code?: boolean;
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  onChange?: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  onCodeChange?: (codigo: string) => void;
  className?: string;
}

export default function Input({
  icon,
  placeholder = "",
  type = "text",
  label = "",
  labelIcon,
  textarea,
  error,
  errorMessage,
  required,
  loading,
  maxLength = 0,
  email,
  password,
  code,
  value,
  defaultValue,
  onChange,
  onCodeChange,
  className,
  ...props
}: BaseInputProps) {
  const [verSenha, setVerSenha] = useState(false);

  const [internalLength, setInternalLength] = useState(() => {
    const initialValue = value ?? defaultValue ?? "";
    return String(initialValue).length;
  });

  const [codeDigits, setCodeDigits] = useState<string[]>(() => {
    const inicial = String(value ?? defaultValue ?? "")
      .replace(/\D/g, "")
      .slice(0, 6);
    return Array.from({ length: 6 }, (_, index) => inicial[index] ?? "");
  });

  const codeInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isControlled = value !== undefined;
  const currentLength = isControlled ? String(value).length : internalLength;

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const val = e.target.value;
    if (maxLength > 0 && val.length > maxLength) return;

    if (!isControlled) {
      setInternalLength(val.length);
    }
    onChange?.(e);
  };

  const atualizarCodigo = (novos: string[]) => {
    setCodeDigits(novos);
    onCodeChange?.(novos.join(""));
  };

  const handleCodeChange = (
    e: ChangeEvent<HTMLInputElement>,
    index: number,
  ) => {
    const char = e.target.value.replace(/\D/g, "").slice(-1);
    const novos = [...codeDigits];
    novos[index] = char;
    atualizarCodigo(novos);
    onChange?.(e);

    if (char && index < 5) {
      codeInputRefs.current[index + 1]?.focus();
    }
  };

  const handleCodePaste = (
    e: ClipboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    const colado = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!colado) return;

    e.preventDefault();
    const novos = [...codeDigits];
    let posicao = index;

    for (const digito of colado) {
      if (posicao > 5) break;
      novos[posicao] = digito;
      posicao += 1;
    }

    atualizarCodigo(novos);
    codeInputRefs.current[Math.min(posicao, 5)]?.focus();
  };

  const handleCodeKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (e.key === "Backspace" && !e.currentTarget.value && index > 0) {
      const novos = [...codeDigits];
      novos[index - 1] = "";
      atualizarCodigo(novos);
      codeInputRefs.current[index - 1]?.focus();
    }
  };

  return code ? (
    <div className={`container ${error ? "error" : ""}`}>
      {label && (
        <label htmlFor={label} className="label">
          {labelIcon && <Icon name={labelIcon} size={20} />}
          {label} {required && "*"}
        </label>
      )}
      <div className={style.code}>
        {Array.from({ length: 6 }).map((_, index) => (
          <input
            key={index}
            ref={(el) => {
              codeInputRefs.current[index] = el;
            }}
            id={label ? `${label}-${index}` : undefined}
            value={codeDigits[index]}
            onChange={(e) => handleCodeChange(e, index)}
            onKeyDown={(e) => handleCodeKeyDown(e, index)}
            onPaste={(e) => handleCodePaste(e, index)}
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            aria-label={`Dígito ${index + 1}`}
            style={{ textAlign: "center", fontSize: "1.5rem", fontWeight: 500 }}
            {...(required && { required })}
            {...(props as InputHTMLAttributes<HTMLInputElement>)}
          />
        ))}
      </div>
      {error && errorMessage && (
        <span className="input_mensagem">{errorMessage}</span>
      )}
    </div>
  ) : (
    <div className={`container ${error ? style.error : ""}`}>
      {label && (
        <label htmlFor={label} className="label">
          {labelIcon && <Icon name={labelIcon} size={20} />}
          {label} {required && "*"}
        </label>
      )}

      <div
        className={`
          ${textarea ? style.textarea : style.input} 
          ${!textarea && !icon && !password ? style.noIcon : ""}
          ${className ?? ""}
        `}
      >
        {textarea ? (
          <textarea
            id={label}
            placeholder={placeholder}
            maxLength={maxLength > 0 ? maxLength : undefined}
            value={value}
            defaultValue={defaultValue}
            onChange={handleChange}
            {...(props as TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <>
            <input
              id={label}
              type={
                password
                  ? verSenha
                    ? "text"
                    : "password"
                  : email
                    ? "email"
                    : type || "text"
              }
              placeholder={placeholder}
              maxLength={maxLength > 0 ? maxLength : undefined}
              value={value}
              defaultValue={defaultValue}
              onChange={handleChange}
              style={{
                paddingLeft: icon || loading ? 36 : 10,
                paddingRight: password ? 40 : 10,
                ...props.style,
              }}
              {...(props as InputHTMLAttributes<HTMLInputElement>)}
            />
            {loading ? (
              <Icon
                name="loading"
                size={20}
                className={`icon ${style.loading}`}
              />
            ) : (
              icon && <Icon name={icon} size={20} className="icon" />
            )}
            {password && (
              <button
                type="button"
                onClick={() => setVerSenha(!verSenha)}
                className={style.password}
              >
                {verSenha ? (
                  <Icon name="eye" size={20} />
                ) : (
                  <Icon name="eyeclosed" size={20} />
                )}
              </button>
            )}
          </>
        )}
      </div>

      <div className={`flex between ${style.footer}`}>
        {error && errorMessage ? (
          <span className="input_mensagem">{errorMessage}</span>
        ) : (
          <span />
        )}

        {maxLength > 0 && !textarea && (
          <span
            className={style.counter}
            style={{
              color:
                currentLength > 0
                  ? currentLength === maxLength
                    ? "var(--error)"
                    : "var(--foreground)"
                  : "var(--off)",
            }}
          >
            {currentLength}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
