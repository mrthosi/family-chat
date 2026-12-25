import { css } from "lit";

/** Table, hand and seat styles shared by the card games of every pack. */
export const cardStyles = css`
  .face {
    display: block;
    width: 100%;
    height: auto;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35));
  }
  .suit {
    vertical-align: -5px;
  }
  .seats {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
  }
  .seat {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    padding: 5px 11px;
    border-radius: 16px;
    border: 2px solid transparent;
    background: var(--fc-surface);
    font-size: 14px;
  }
  .seat .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 120px;
  }
  .seat .mini {
    width: 12px;
    flex: none;
  }
  .seat.on {
    border-color: var(--fc-accent);
  }
  .seat.gone {
    opacity: 0.5;
    text-decoration: line-through;
  }
  .table {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: center;
    gap: 14px;
    margin: 14px 0;
  }
  .stack {
    width: 84px;
    text-align: center;
    font-size: 13px;
    color: var(--fc-muted);
  }
  .stack .face {
    margin-bottom: 4px;
  }
  .hand {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    margin-top: 10px;
  }
  .hand button {
    width: clamp(62px, 18vw, 88px);
    border-radius: 8px;
    transition: transform 0.12s;
  }
  .hand.many button {
    width: clamp(52px, 14.6vw, 70px);
  }
  .hand button.can {
    transform: translateY(-4px);
    outline: 2px solid var(--fc-accent);
    outline-offset: 1px;
  }
  .hand button.no {
    opacity: 0.55;
  }
  .hand button[disabled] {
    cursor: default;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 10px 0;
  }
  .btn[disabled] {
    opacity: 0.5;
  }
`;
