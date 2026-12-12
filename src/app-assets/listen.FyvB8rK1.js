// src/app/kit/listen.ts
function listen(type, handler, options) {
	return (el) => el.addEventListener(type, handler, options);
}
export { listen as t };
