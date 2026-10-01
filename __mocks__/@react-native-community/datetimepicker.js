// Jest picks this up automatically in place of the native picker, which can't
// run outside a device. Pressing the fake picks Sep 30 2026, 20:05 via
// onValueChange; long-pressing it dismisses it via onDismiss — the component
// must not rely on the deprecated onChange.
const React = require("react");
const { Pressable } = require("react-native");

function MockDateTimePicker(props) {
  return React.createElement(Pressable, {
    testID: props.testID,
    accessibilityRole: "button",
    accessibilityLabel: "Date picker",
    onPress: () => props.onValueChange({ type: "set" }, new Date(2026, 8, 30, 20, 5)),
    onLongPress: () => props.onDismiss(),
  });
}

module.exports = { __esModule: true, default: MockDateTimePicker };
