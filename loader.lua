--!strict

local ref="0fa45c55beb8f1169a4d593c9433da5d75d08a19"
local base="https://raw.githubusercontent.com/Top76/dex-explorer/"..ref.."/"
local path="dex-explorer/runtime/"..ref..".lua"
local chunk
if type(readfile)=="function" then
 local ok,data=pcall(readfile,path)
 if ok and type(data)=="string" and #data>0 then
  local compiled,value=pcall(loadstring,data,"@DexExplorer/Bootstrap")
  if compiled and type(value)=="function" then chunk=value end
 end
end
if not chunk then
 local data=game:HttpGet(base.."src/Runtime/Bootstrap.luau")
 assert(type(data)=="string" and #data>0,"Dex Explorer bootstrap download returned no source")
 local problem
 chunk,problem=loadstring(data,"@DexExplorer/Bootstrap")
 assert(chunk,"Dex Explorer bootstrap failed: "..tostring(problem))
 if type(makefolder)=="function" then pcall(makefolder,"dex-explorer") pcall(makefolder,"dex-explorer/runtime") end
 if type(writefile)=="function" then pcall(writefile,path,data) end
end
return chunk()(base)
