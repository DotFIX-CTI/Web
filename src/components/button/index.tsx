import Link from "next/link";
import Icon, { IconName } from "@/utils/icon";
import {
  ReactNode,
  ButtonHTMLAttributes,
  AnchorHTMLAttributes,
  CSSProperties,
} from "react";
import style from "./button.module.css";

export type ButtonVariant = "default" | "secondary" | "attention" | "logout";

type BaseProps = {
  children?: ReactNode;
  variant?: ButtonVariant;
  icon: IconName;
  className?: string;
  noText?: boolean;
  reverse?: boolean;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  target?: string;
};

type ButtonAsButton = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    link?: undefined;
  };

type ButtonAsLink = BaseProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    link: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export default function Button(props: ButtonProps) {
  const {
    children,
    variant = "default",
    icon,
    link,
    className = "",
    noText,
    reverse,
    fullWidth,
    loading,
    disabled,
    target,
    ...rest
  } = props;

  const variantClass = style[variant] || style.default;

  const customStyle: CSSProperties = {
    ...(fullWidth
      ? { width: "100%" }
      : noText
        ? { width: 40, padding: 0 }
        : { width: "fit-content" }),
    ...(reverse && { flexDirection: "row-reverse" }),
  };

  if (link) {
    const classNameFinal = `${style.button} ${variantClass} ${className}`;
    const conteudo = (
      <>
        {icon && <Icon name={icon} size={20} />}
        {children}
      </>
    );

    // mailto:, tel:, http(s) etc. precisam de navegação nativa; o Link do
    // Next só deve tratar rotas internas.
    if (/^(\/|#|\?)/.test(link)) {
      return (
        <Link
          href={link}
          className={classNameFinal}
          style={customStyle}
          target={target}
          {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {conteudo}
        </Link>
      );
    }

    return (
      <a
        href={link}
        className={classNameFinal}
        style={customStyle}
        target={target}
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {conteudo}
      </a>
    );
  }

  return (
    <button
      className={`${style.button} ${variantClass} ${className}`}
      style={customStyle}
      disabled={loading || disabled}
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      <Icon
        name={loading ? "loading" : icon}
        size={20}
        className={loading ? style.loading_botao : ""}
      />
      {children}
    </button>
  );
}
