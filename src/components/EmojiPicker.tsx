
import "./EmojiPicker.css";

// Defines the information received from the parent.
type EmojiPickerProps = {
  value: string;
  onChange: (emoji: string) => void;
  disabled?: boolean;
};

// Groups emojis by their purpose.
const EMOJI_GROUPS = [
  {
    name: "General",
    emojis: [
      "📁", "📌", "📋", "⭐", "🎯", "🔥",
      "⚡", "🏆", "💡", "✅", "🔔", "💎",
    ],
  },
  {
    name: "School & Work",
    emojis: [
      "📚", "🎓", "📝", "💻", "💼", "📅",
      "📖", "✏️", "📊", "🧠", "📎", "🖥️",
    ],
  },
  {
    name: "Health & Fitness",
    emojis: [
      "❤️", "🏋️", "🏀", "⚽", "🏃", "🧘",
      "💧", "🍎", "🥗", "🚴", "💪", "🛏️",
    ],
  },
  {
    name: "Personal & Lifestyle",
    emojis: [
      "🏠", "🌱", "☕", "🛒", "🧹", "🐶",
      "🚗", "✈️", "🌎", "🌞", "🌙", "🛍️",
    ],
  },
  {
    name: "Entertainment & Creativity",
    emojis: [
      "🎮", "🎵", "🎨", "🎬", "📷", "🎧",
      "🎸", "🎤", "🎭", "🎉", "🎲", "🧩",
    ],
  },
  {
    name: "Money & Goals",
    emojis: [
      "💰", "💵", "💳", "📈", "🏦", "🪙",
      "💸", "🚀", "🥇", "🔑", "🎁", "⏳",
    ],
  },
];

// Displays a reusable emoji selection panel.
function EmojiPicker({
  value,
  onChange,
  disabled = false,
}: EmojiPickerProps) {
  return (
    <div className="lyfe-emoji-picker">

      <div className="emoji-picker-header">
        <span>Choose an emoji</span>

        <span className="emoji-picker-preview">
          {value}
        </span>
      </div>

      <div className="emoji-picker-scroll">

        {EMOJI_GROUPS.map((group) => (
          <div
            className="emoji-picker-group"
            key={group.name}
          >
            <h4>{group.name}</h4>

            <div
              className="emoji-picker-grid"
              role="group"
              aria-label={group.name}
            >
              {group.emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className={
                    value === emoji
                      ? "emoji-option selected"
                      : "emoji-option"
                  }
                  aria-label={`Select ${emoji}`}
                  aria-pressed={value === emoji}
                  disabled={disabled}
                  onClick={() => onChange(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}

      </div>

    </div>
  );
}

export default EmojiPicker;
