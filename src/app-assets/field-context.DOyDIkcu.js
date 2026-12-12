import { J as madeLabel } from "./hugeicons.ChDgbBeh.js";
import { u as dynamic } from "./web.dev.CAipSST6.js";
import { J as untrack, O as merge, S as useContext, c as createComponent, k as omit, l as createContext } from "./solid.dev.0vK90Kku.js";
// node_modules/@ui-sdk/solid/dist/solid/field-context.js
var FieldContext = createContext(null);
function useFieldControl(own) {
	const field = useContext(FieldContext);
	if (!field) return null;
	return {
		name: field.name,
		disabled: field.disabled,
		props: (props) => {
			const merged = field.slot("control", () => ({
				id: untrack(() => (own ?? props).id),
				describedBy: props["aria-describedby"]
			}), merge(omit(props, "id", "aria-labelledby"), { get "aria-labelledby"() {
				return madeLabel(props["aria-labelledby"]) ? void 0 : props["aria-labelledby"];
			} }));
			return merge(merged, {
				get "aria-labelledby"() {
					return merged["aria-labelledby"] ?? props["aria-labelledby"];
				},
				get "data-slot"() {
					return props["data-slot"];
				}
			});
		}
	};
}
function joinField(field, props, tag) {
	if (!field) return props;
	let last;
	let joined;
	return merge(props, { get render() {
		const render = props.render;
		if (!joined || render !== last) {
			last = render;
			joined = (merged, state) => {
				const element = field.props(merged);
				if (typeof render === "function") return render(element, state);
				return createComponent(dynamic(() => tag), element);
			};
		}
		return joined;
	} });
}
export { useFieldControl as n, joinField as t };
