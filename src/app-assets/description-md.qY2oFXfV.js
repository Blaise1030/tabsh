import { c as createComponent } from "./solid.dev.0vK90Kku.js";
import { n as chatTree, r as visit, t as Markdown } from "./markdown.DXQLrWne.js";
// src/app/panel/description-tree.ts
var WEB = /^https?:\/\//i;
var IMAGE = "Image";
function descriptionTree(text) {
	const tree = chatTree(text);
	visit(tree, (node, index, parent) => {
		if (index == null || !parent) return;
		if (node.type === "link" && !WEB.test(node.url)) {
			parent.children.splice(index, 1, ...node.children);
			return index;
		}
		if (node.type === "image") {
			const label = {
				type: "text",
				value: node.alt || IMAGE
			};
			const link = {
				type: "link",
				url: node.url,
				title: node.title ?? null,
				children: [label]
			};
			const web = WEB.test(node.url) && parent.type !== "link";
			parent.children[index] = web ? link : label;
		}
	});
	return tree;
}
// src/app/panel/description-md.tsx
function DescriptionMarkdown(props) {
	return createComponent(Markdown, {
		get text() {
			return props.text;
		},
		parse: descriptionTree,
		class: "pr-description-body wrap-anywhere [&_ol]:list-decimal [&_ul]:list-disc"
	});
}
export { DescriptionMarkdown };
