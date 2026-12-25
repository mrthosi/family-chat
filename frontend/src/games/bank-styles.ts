import { css } from "lit";

/** Bets offered as buttons, besides going all in. */
export const BETS = [5, 10, 20, 50];

/** Styles of the games played with chips against the bank. */
export const bankStyles = css`
  .state {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 12px;
    white-space: nowrap;
  }
  .chip {
    min-width: 56px;
    padding: 14px 0;
    border-radius: 50%;
    border: 3px dashed var(--fc-accent);
  }
  .held {
    width: clamp(62px, 18vw, 88px);
  }
  .title {
    font-weight: 600;
    margin-bottom: 6px;
  }
  .line {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 0;
    border-top: 1px solid var(--fc-divider);
  }
  .who {
    flex: 0 0 96px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    font-size: 14px;
  }
  .who .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .who .muted {
    font-size: 12px;
  }
  .cards {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .cards > div {
    width: 38px;
  }
  .change {
    font-size: 16px;
  }
  .change.won {
    color: #2e9e4f;
  }
  .change.lost {
    color: var(--fc-danger);
  }
`;
