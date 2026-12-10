"use client";

import Image from "next/image";
import Icon, { IconName } from "@/utils/icon";
import AvatarIniciais from "@/utils/avatarIniciais";
import { useState, useRef, useEffect, useMemo } from "react";
import style from "./select.module.css";

export interface Option {
  label: string;
  value: string;
  imagem?: string;
}

interface SelectProps {
  label: string;
  options?: Option[];
  value?: string;
  onChange?: (value: string) => void;
  icon?: IconName;
  error?: boolean;
  errorMessage?: string;
  required?: boolean;
  placeholder?: string;
}

function OptionAvatar({ src, alt }: { src?: string; alt: string }) {
  const resolvido = src?.trim() ?? "";
  const [estado, setEstado] = useState({ origem: src, atual: resolvido });

  if (estado.origem !== src) {
    setEstado({ origem: src, atual: resolvido });
  }

  if (!estado.atual) {
    return (
      <AvatarIniciais nome={alt} size={22} className={style.optionAvatar} />
    );
  }

  return (
    <Image
      src={estado.atual}
      alt={alt}
      width={22}
      height={22}
      className={style.optionAvatar}
      unoptimized
      onError={() => setEstado((prev) => ({ ...prev, atual: "" }))}
    />
  );
}

export default function Select({
  label,
  options = [],
  value,
  onChange,
  icon,
  error,
  errorMessage,
  required,
  placeholder = "Selecione uma opção",
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDropUp, setIsDropUp] = useState(false);
  const [internalValue, setInternalValue] = useState<string | undefined>(value);

  const containerRef = useRef<HTMLDivElement>(null);

  const isControlled = value !== undefined;
  const activeValue = isControlled ? value : internalValue;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === activeValue),
    [options, activeValue],
  );

  // Sincronização com sistema externo (DOM / evento global do documento)
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleToggle = () => {
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const dropdownHeight = 200;
      setIsDropUp(spaceBelow < dropdownHeight + 20);
    }
    setIsOpen((prev) => !prev);
  };

  const handleSelect = (option: Option) => {
    if (!isControlled) {
      setInternalValue(option.value);
    }
    setIsOpen(false);
    if (onChange) {
      onChange(option.value);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`${style.container} ${error ? "error" : ""}`}
    >
      <label className="label">
        {label} {required && "*"}
      </label>

      <div className={`${style.selectWrapper} ${error ? "error" : ""}`}>
        <button
          type="button"
          className={`${style.trigger} ${isOpen ? style.active : ""}`}
          onClick={handleToggle}
        >
          {icon && <Icon name={icon} size={20} className={style.leftIcon} />}

          <span className={style.triggerContent}>
            {selectedOption?.imagem !== undefined && (
              <OptionAvatar
                src={selectedOption.imagem}
                alt={selectedOption.label}
              />
            )}
            <span
              className={
                selectedOption ? style.selectedValue : style.placeholder
              }
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>

          <Icon
            name="dropdown"
            size={16}
            className={`${isOpen ? style.rotated : ""}`}
          />
        </button>

        {isOpen && (
          <ul
            className={`${style.optionsList} ${
              isDropUp ? style.dropdownUp : style.dropdownDown
            }`}
          >
            {options.map((option) => (
              <li
                key={option.value}
                className={`${style.optionItem} ${
                  selectedOption?.value === option.value ? style.selected : ""
                }`}
                onClick={() => handleSelect(option)}
              >
                {option.imagem !== undefined && (
                  <OptionAvatar src={option.imagem} alt={option.label} />
                )}
                <span className={style.optionLabel}>{option.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && errorMessage && (
        <span className="input_mensagem">{errorMessage}</span>
      )}
    </div>
  );
}
