param([Parameter(Mandatory=$true)][string]$Proyecto)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $Proyecto).Path
$lib=Join-Path $root 'src/lib/communities.ts'
$settings=Join-Path $root 'src/components/settings/CommunitySettings.tsx'
$a=[IO.File]::ReadAllText($lib); $b=[IO.File]::ReadAllText($settings)
$rx=[regex]'(?s)(\b(?:export\s+)?type\s+ChannelType\s*=\s*)(.*?)(;)'
$m=$rx.Match($a)
if(!$m.Success -or $m.Groups[2].Value -notmatch 'voice_link'){throw 'No se encontro ChannelType esperado. No se modificaron archivos.'}
if($m.Groups[2].Value -notmatch '["'']ranking["'']'){$a=$rx.Replace($a,{param($x) $x.Groups[1].Value+$x.Groups[2].Value.TrimEnd()+' | "ranking";'},1)}
$rt=[regex]'(?s)(\bconst\s+types\s*:\s*ChannelType\[\]\s*=\s*\[)(.*?)(\])'
$n=$rt.Match($b)
if(!$n.Success -or $n.Groups[2].Value -notmatch 'voice_link'){throw 'No se encontro lista de tipos esperada. No se modificaron archivos.'}
if($n.Groups[2].Value -notmatch '["'']ranking["'']'){$b=$rt.Replace($b,{param($x) $x.Groups[1].Value+$x.Groups[2].Value.TrimEnd().TrimEnd(',')+",'ranking']"},1)}
$utf8=New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText($lib,$a,$utf8);[IO.File]::WriteAllText($settings,$b,$utf8)
Copy-Item -Path (Join-Path $PSScriptRoot 'src/*') -Destination (Join-Path $root 'src') -Recurse -Force
Write-Host 'Actualizacion aplicada. Ejecuta npm run build.'
