# Photoshop MCP 安装脚本（Windows PowerShell 7+ / 5.1 均可）
# 用法：
#   powershell -ExecutionPolicy Bypass -File install.ps1
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Python "C:\Path\python.exe"
param(
    [string]$Python = "",
    [switch]$SkipConfig
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Venv = Join-Path $Root ".venv"
$VenvPy = Join-Path $Venv "Scripts\python.exe"

function Test-PythonSpec {
    param([string]$Spec)
    if ([string]::IsNullOrWhiteSpace($Spec)) { return $null }
    $parts = $Spec.Split(" ", 2)
    $exe = $parts[0]
    $pre = @()
    if ($parts.Length -gt 1) { $pre = @($parts[1]) }
    try {
        $version = & $exe @pre -c "import sys; print('%d.%d' % sys.version_info[:2])" 2>$null
    } catch {
        return $null
    }
    if ($LASTEXITCODE -ne 0 -or -not $version) { return $null }
    $nums = $version.Trim().Split(".")
    if ($nums.Length -lt 2) { return $null }
    if ([int]$nums[0] -ne 3 -or [int]$nums[1] -lt 10) { return $null }
    return [pscustomobject]@{ Exe = $exe; Pre = $pre; Version = $version.Trim() }
}

function Find-Python {
    param([string]$Preferred)
    $candidates = New-Object System.Collections.ArrayList
    if ($Preferred) { [void]$candidates.Add($Preferred) }
    foreach ($name in @("python", "py -3.14", "py -3.13", "py -3.12", "py -3.11", "py -3.10", "py -3", "py")) {
        [void]$candidates.Add($name)
    }
    # 常见的按用户安装的 Python（避免 py 启动器指向已卸载版本）
    $localPython = Join-Path $env:LOCALAPPDATA "Python"
    if (Test-Path $localPython) {
        Get-ChildItem $localPython -Directory -Filter "pythoncore-*" |
            ForEach-Object { [void]$candidates.Add((Join-Path $_.FullName "python.exe")) }
    }
    foreach ($candidate in $candidates) {
        $found = Test-PythonSpec $candidate
        if ($found) { return $found }
    }
    return $null
}

Write-Host "== Photoshop MCP 安装 ==" -ForegroundColor Cyan
Write-Host "项目目录: $Root"

if (-not (Test-Path $VenvPy)) {
    $python = Find-Python $Python
    if (-not $python) {
        throw "未找到可用的 Python 3.10+。请安装 Python 并勾选 Add to PATH，或用 -Python 指定 python.exe 的完整路径。"
    }
    Write-Host "使用 Python $($python.Version): $($python.Exe) $($python.Pre -join ' ')"
    Write-Host "创建虚拟环境 .venv ..."
    & $python.Exe @($python.Pre + @("-m", "venv", $Venv))
    if (-not (Test-Path $VenvPy)) { throw "虚拟环境创建失败：$VenvPy" }
} else {
    Write-Host "复用已有虚拟环境 .venv"
}

Write-Host "安装依赖 ..."
& $VenvPy -m pip install --disable-pip-version-check -q --upgrade pip
& $VenvPy -m pip install --disable-pip-version-check -q -r (Join-Path $Root "requirements.txt")

if (-not $SkipConfig) {
    $configPath = Join-Path $Root "config.json"
    if (Test-Path $configPath) {
        Write-Host "config.json 已存在，保留原配置"
    } else {
        & $VenvPy -c "from psmcp.config import write_default_config; print('已生成:', write_default_config())"
    }
}

Write-Host "检查工具注册 ..."
$toolCount = (& $VenvPy -m psmcp --print-tools | Measure-Object -Line).Lines
if ($toolCount -lt 80) { throw "工具注册数量异常：$toolCount，请检查依赖是否安装完整。" }
Write-Host "已注册工具数: $toolCount"

Write-Host ""
Write-Host "完成。接下来：" -ForegroundColor Green
Write-Host "  1) 打开 Photoshop（或让服务通过 ps_launch 自动启动）"
Write-Host "  2) 在 AI 客户端里添加 MCP 服务器，命令如下："
Write-Host "     $VenvPy -m psmcp"
Write-Host "  3) 测试连通性：$VenvPy scripts\dev_check.py"
Write-Host "  4) 想用 HTTP 方式：双击 start-http.bat，地址 http://127.0.0.1:8765/mcp"
Write-Host "  5) 客户端配置示例见 docs\CLIENTS.md，工具手册见 docs\TOOLS.md，能力边界见 docs\CAPABILITIES.md"

