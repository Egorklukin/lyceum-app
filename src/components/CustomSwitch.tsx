import React from "react";
import { Icon16Snowflake } from "@vkontakte/icons";
import "./CustomSwitch.css";

//@ts-ignore
export function CustomSwitch({ checked, onChange, ...props }) {
  return (
    <label className="CustomSwitch">
      {/* Скрытый нативный инпут для управления состоянием */}
      <input
        type="checkbox"
        className="CustomSwitch__input"
        checked={checked}
        onChange={onChange}
        {...props}
      />

      {/* Дорожка свитча */}
      <div className="CustomSwitch__track">
        {/* Кружок, в который мы кладем иконку */}
        <div className="CustomSwitch__thumb">
          <Icon16Snowflake className="CustomSwitch__icon" />
        </div>
      </div>
    </label>
  );
}
