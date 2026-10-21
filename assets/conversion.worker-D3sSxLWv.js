(function(){var e=`/libresvip-pwa/assets/libresvip-2.9.2-py3-none-any-CjZZyRN1.whl`,t=`/libresvip-pwa/assets/wanakana_python-1.2.2-py3-none-any-mmo05MrR.whl`;function n(e,t,n){let r=e&&e!==`Error`?`${e}: ${t}`:t;return n?`${r}\n${n}`:r}function r(e){if(typeof e==`string`)return e;if(e instanceof Error)return n(e.name,e.message,e.stack);if(e&&typeof e==`object`){let t=e,r=typeof t.name==`string`?t.name:`Error`,i=typeof t.message==`string`?t.message:``,a=typeof t.stack==`string`?t.stack:void 0;if(i)return n(r,i,a);try{return JSON.stringify(e,null,2)}catch{return String(e)}}return String(e)}function i(e){if(e instanceof Error)return{name:e.name,message:e.message,stack:e.stack};if(e&&typeof e==`object`&&`message`in e){let t=e;return{name:typeof t.name==`string`?t.name:`Error`,message:String(t.message),stack:typeof t.stack==`string`?t.stack:void 0}}return{name:`Error`,message:r(e)}}function a(e){let t=e.split(/[\\/]/).pop()??e,n=t.lastIndexOf(`.`);return n>0?t.slice(0,n):t}function o(e,t,n){let r=t.startsWith(`.`)?t.slice(1):t,i=r?`.${r}`:``,a=`${e}${i}`,o=1;for(;n.has(a);)a=`${e} (${o})${i}`,o+=1;return n.add(a),a}let s=`https://testingcf.jsdelivr.net/pyodide/v314.0.7/full/`,c=`${s}pyodide.mjs`,l=typeof location<`u`?location.origin:`http://localhost:5173`,u=`/tmp/libresvip-pwa/wheels`,d=[{fileName:`libresvip-2.9.2-py3-none-any.whl`,url:D(e,l)},{fileName:`wanakana_python-1.2.2-py3-none-any.whl`,url:D(t,l)}],f=null,p=null;self.onmessage=e=>{m(e.data)};async function m(e){try{switch(e.type){case`init`:e.force&&(f=null,p=null),await h(),x(e.id,void 0);break;case`version`:x(e.id,await _());break;case`pluginInfos`:x(e.id,await v(e.language??`en_US`));break;case`convert`:x(e.id,await y(e.id,e.request))}}catch(t){S(e.id,t)}}async function h(){return f||(f=g().catch(e=>{throw p=i(e),p}),f)}async function g(){let{loadPyodide:e}=await import(
/* @vite-ignore */
c),t=await e({indexURL:s});await t.loadPackage([`micropip`,`lxml`,`ujson`]);let n=await E(t);return await t.runPythonAsync(`
import micropip
await micropip.install(${JSON.stringify([...n,`minijinja`,`yaml-rs`,`zipctl`])}, keep_going=True)
`),t}async function _(){return(await b()).runPythonAsync(`
import importlib.metadata
importlib.metadata.version("libresvip")
`)}async function v(e){let t=await(await b()).runPythonAsync(`
import enum
import gettext
from functools import partial
from typing import get_args, get_type_hints

from libresvip.core.compat import json
from libresvip.extension.base import ReadOnlyConverterMixin, WriteOnlyConverterMixin
from libresvip.extension.manager import get_translation, middleware_manager, plugin_manager
from pydantic._internal._core_utils import CoreSchemaOrField
from pydantic.json_schema import GenerateJsonSchema, JsonSchemaValue
from typing_extensions import override

language = ${JSON.stringify(e)}
translator = get_translation(language)

class GettextGenerateJsonSchema(GenerateJsonSchema):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.translator = translator

    @override
    def generate_inner(self, schema: CoreSchemaOrField) -> JsonSchemaValue:
        json_schema = super().generate_inner(schema)
        if "title" in json_schema:
            json_schema["title"] = self.translator.gettext(json_schema["title"])
        if "description" in json_schema:
            json_schema["description"] = self.translator.gettext(json_schema["description"])
        return json_schema

def option_schema(option_cls):
    json_schema = option_cls.model_json_schema(schema_generator=GettextGenerateJsonSchema)
    json_schema.pop("title", None)
    if "properties" in json_schema:
        json_schema["required"] = list(json_schema["properties"].keys())
    ui_schema = {"ui:submitButtonOptions": {"norender": True}}
    for field_name, field_info in option_cls.model_fields.items():
        annotation = field_info.annotation
        if isinstance(annotation, type) and issubclass(annotation, enum.Enum):
            enum_names = []
            type_hints = get_type_hints(annotation, include_extras=True)
            annotations = None
            if "_value_" in type_hints:
                value_args = get_args(type_hints["_value_"])
                if len(value_args) >= 2:
                    model = value_args[1]
                    if hasattr(model, "model_fields"):
                        annotations = model.model_fields
            if annotations is None:
                continue
            for enum_item in annotation:
                if enum_item.name in annotations:
                    enum_field = annotations[enum_item.name]
                    enum_names.append(translator.gettext(enum_field.title))
            ui_schema[field_name] = {"ui:enumNames": enum_names}
    return json_schema, ui_schema, option_cls().model_dump(mode="json")

def serialize_plugin(identifier, plugin, category):
    if category == "input":
        option_cls = plugin.input_option_cls
    elif category == "output":
        option_cls = plugin.output_option_cls
    else:
        option_cls = plugin.process_option_cls
    json_schema, ui_schema, default_value = option_schema(option_cls)
    info = {
        "identifier": identifier,
        "category": category,
        "name": translator.gettext(plugin.info.name),
        "version": str(plugin.version),
        "description": translator.gettext(plugin.info.description) if plugin.info.description else "",
    "author": translator.gettext(plugin.info.author) if plugin.info.author else "",
    "website": plugin.info.website or "",
    "fileFormat": translator.gettext(plugin.info.file_format) if hasattr(plugin.info, "file_format") else translator.gettext(plugin.info.name),
    "suffixes": [
        part.strip().removeprefix(".")
        for raw in (getattr(plugin.info, "suffixes", None) or [getattr(plugin.info, "suffix", "")])
        for part in str(raw).split(",")
        if part.strip().removeprefix(".")
    ],
    "iconBase64": getattr(plugin.info, "icon_base64", None) or "",
    "jsonSchema": json_schema,
    "uiSchema": ui_schema,
    "defaultValue": default_value,
  }
    return info

plugins = plugin_manager.plugins.get("svs", {})
middlewares = middleware_manager.plugins.get("middleware", {})
payload = {
    "input": {
        identifier: serialize_plugin(identifier, plugin, "input")
        for identifier, plugin in plugins.items()
        if not issubclass(plugin, WriteOnlyConverterMixin)
    },
    "output": {
        identifier: serialize_plugin(identifier, plugin, "output")
        for identifier, plugin in plugins.items()
        if not issubclass(plugin, ReadOnlyConverterMixin)
    },
    "middleware": {
        identifier: serialize_plugin(identifier, plugin, "middleware")
        for identifier, plugin in middlewares.items()
    },
}
json.dumps(payload)
`);return JSON.parse(t)}async function y(e,t){let n=await b(),r=[],s=/* @__PURE__ */ new Set;for(let c of t.tasks){C(e,{type:`task-started`,taskId:c.id});let l=`/tmp/libresvip-pwa/${c.id}`,u=`${l}/${w(c.name)}`,d=o(a(c.name),t.outputFormat,s),f=`${l}/${d}`;try{n.FS.mkdirTree(l),n.FS.writeFile(u,new Uint8Array(c.data));let i=await n.runPythonAsync(`
import traceback
from pathlib import Path

from libresvip.core.compat import json
from libresvip.core.warning_types import CatchWarnings
from libresvip.extension.manager import middleware_manager, plugin_manager

input_format = ${JSON.stringify(c.inputFormat)}
output_format = ${JSON.stringify(t.outputFormat)}
input_path = Path(${JSON.stringify(u)})
output_path = Path(${JSON.stringify(f)})
input_options = json.loads(${O(t.inputOptions)})
output_options = json.loads(${O(t.outputOptions)})
middleware_options = json.loads(${O(t.middlewareOptions)})

try:
    warnings = []
    input_plugin = plugin_manager.plugins.get("svs", {})[input_format]
    output_plugin = plugin_manager.plugins.get("svs", {})[output_format]
    with CatchWarnings() as w:
        project = input_plugin.load(input_path, input_options)
    if w.output:
        warnings.append(w.output)
    for middleware_id, options in middleware_options.items():
        middleware = middleware_manager.plugins.get("middleware", {}).get(middleware_id)
        if middleware:
            with CatchWarnings() as w:
                project = middleware.process(project, options)
            if w.output:
                warnings.append(w.output)
    with CatchWarnings() as w:
        output_plugin.dump(output_path, project, output_options)
    if w.output:
        warnings.append(w.output)
    result = {"ok": True, "warnings": warnings}
except Exception:
    result = {"ok": False, "error": traceback.format_exc()}
json.dumps(result)
`),a=JSON.parse(i);if(!a.ok){C(e,{type:`task-failed`,taskId:c.id,error:{name:`ConversionError`,message:a.error}});continue}for(let t of a.warnings)C(e,{type:`task-warning`,taskId:c.id,warning:t});let o=n.FS.readFile(f),s=new Uint8Array(o).buffer,p={taskId:c.id,fileName:d,mime:`application/octet-stream`,data:s,warnings:a.warnings};r.push(p),C(e,{type:`task-completed`,taskId:c.id,output:p})}catch(t){C(e,{type:`task-failed`,taskId:c.id,error:i(t)})}finally{T(n,l)}}return{outputs:r}}async function b(){if(p)throw p;return h()}function x(e,t){self.postMessage({id:e,type:`success`,value:t})}function S(e,t){self.postMessage({id:e,type:`error`,error:i(t)})}function C(e,t){self.postMessage({id:e,type:`event`,event:t})}function w(e){return e.replace(/[\\/:*?"<>|]/g,`_`)}function T(e,t){try{for(let n of e.FS.readdir(t)){if(n===`.`||n===`..`)continue;let r=`${t}/${n}`;try{e.FS.unlink(r)}catch{T(e,r)}}e.FS.rmdir(t)}catch{}}async function E(e){let t=await Promise.all(d.map(async e=>{let t=await fetch(e.url);if(!t.ok)throw Error(`Failed to fetch wheel ${e.fileName}: ${t.status} ${t.statusText}`);return{fileName:e.fileName,data:new Uint8Array(await t.arrayBuffer())}}));e.FS.mkdirTree(u);let n=[];for(let r of t){let t=`${u}/${r.fileName}`;e.FS.writeFile(t,r.data),n.push(`emfs:${t}`)}return n}function D(e,t){let n=new URL(e,t);return new URL(`${n.pathname}${n.search}${n.hash}`,t).href}function O(e){return JSON.stringify(JSON.stringify(e))}})();