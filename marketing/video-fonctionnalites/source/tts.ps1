$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$dir = $PSScriptRoot
New-Item -ItemType Directory -Force "$dir\audio" | Out-Null
$scenes = Get-Content "$dir\scenes.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(44100, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($s in $scenes) {
  $syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $syn.SelectVoice('Microsoft Hortense Desktop')
  $syn.Rate = 0
  $syn.SetOutputToWaveFile("$dir\audio\$($s.id).wav", $fmt)
  $syn.Speak($s.say)
  $syn.Dispose()
  Write-Output "$($s.id) ok"
}
