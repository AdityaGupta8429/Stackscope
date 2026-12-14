
$ErrorActionPreference = "Stop"

$Owner = "AdityaGupta8429"
$Repo = "Stackscope"
$Branch = "main"
$Base = "https://api.github.com/repos/$Owner/$Repo"

function Invoke-GitHubAPI {
    param(
        [string]$Method,
        [string]$Url,
        $Body = $null
    )

    if ($null -ne $Body) {
        $Json = ConvertTo-Json -InputObject $Body -Depth 30 -Compress
        return Invoke-RestMethod -Method $Method -Uri $Url `
            -Headers $Headers -ContentType "application/json" -Body $Json
    }

    return Invoke-RestMethod -Method $Method -Uri $Url -Headers $Headers
}

try {
    Write-Host "`n=== STACKSCOPE UPLOADER ===" -ForegroundColor Cyan

    $Root = (Get-Location).Path

    if (!(Test-Path "$Root\package.json") -or
        !(Test-Path "$Root\client") -or
        !(Test-Path "$Root\server")) {
        throw "Wrong folder. Run this from STACKSCOPE project root."
    }

    $SecureToken = Read-Host "Paste GitHub token" -AsSecureString
    $Credential = [System.Net.NetworkCredential]::new("", $SecureToken).Password

    $Headers = @{
        Authorization = "Bearer $Credential"
        Accept = "application/vnd.github+json"
        "X-GitHub-Api-Version" = "2022-11-28"
    }

    Write-Host "Checking GitHub access..." -ForegroundColor Cyan

    $RepoInfo = Invoke-GitHubAPI GET $Base
    $Ref = Invoke-GitHubAPI GET "$Base/git/ref/heads/$Branch"
    $ParentSha = $Ref.object.sha

    $CommitInfo = Invoke-GitHubAPI GET "$Base/git/commits/$ParentSha"
    $BaseTree = $CommitInfo.tree.sha

    $Files = @(
        Get-ChildItem $Root -Recurse -File -Force | Where-Object {
            $Relative = $_.FullName.Substring($Root.Length).TrimStart('\').Replace('\','/')

            $Relative -notmatch '(^|/)(node_modules|dist|\.git|coverage|build)(/|$)' -and
            $Relative -notmatch '(^|/)\.env($|\.)' -or
            $Relative -match '(^|/)\.env\.example$'
        } | Where-Object {
            $_.Name -ne ".DS_Store" -and $_.Extension -ne ".log"
        }
    )

    if ($Files.Count -eq 0) {
        throw "No files found."
    }

    # Secret check before uploading anything
    foreach ($File in $Files) {
        if ($File.Name -eq ".env.example") {
            $Example = Get-Content $File.FullName -Raw
            if ($Example -match 'AIza[0-9A-Za-z_-]{20,}') {
                throw "Real Google API key found in .env.example. Upload stopped."
            }
        }
    }

    Write-Host "Files found: $($Files.Count)" -ForegroundColor Green

    $TreeElements = @()
    $Count = 0

    foreach ($File in $Files) {
        $Relative = $File.FullName.Substring($Root.Length).TrimStart('\').Replace('\','/')

        $Bytes = [System.IO.File]::ReadAllBytes($File.FullName)
        $Encoded = [Convert]::ToBase64String($Bytes)

        $Blob = Invoke-GitHubAPI POST "$Base/git/blobs" @{
            content = $Encoded
            encoding = "base64"
        }

        $TreeElements += @{
            path = $Relative
            mode = "100644"
            type = "blob"
            sha = $Blob.sha
        }

        $Count++

        Write-Progress -Activity "Uploading STACKSCOPE" `
            -Status "$Count / $($Files.Count): $Relative" `
            -PercentComplete (($Count / $Files.Count) * 100)

        Write-Host "Prepared: $Relative" -ForegroundColor Gray
    }

    Write-Progress -Activity "Uploading STACKSCOPE" -Completed

    Write-Host "`nCreating GitHub tree..." -ForegroundColor Cyan

    $Tree = Invoke-GitHubAPI POST "$Base/git/trees" @{
        base_tree = $BaseTree
        tree = @($TreeElements)
    }

    Write-Host "Creating commit..." -ForegroundColor Cyan

    $NewCommit = Invoke-GitHubAPI POST "$Base/git/commits" @{
        message = "Add STACKSCOPE frontend and backend source"
        tree = $Tree.sha
        parents = @($ParentSha)
    }

    $LatestRef = Invoke-GitHubAPI GET "$Base/git/ref/heads/$Branch"

    if ($LatestRef.object.sha -ne $ParentSha) {
        throw "Branch changed during upload. No commit pushed. Check GitHub before retrying."
    }

    Invoke-GitHubAPI PATCH "$Base/git/refs/heads/$Branch" @{
        sha = $NewCommit.sha
        force = $false
    } | Out-Null

    Write-Host "`nSUCCESS! $Count files uploaded." -ForegroundColor Green
    Write-Host "https://github.com/$Owner/$Repo" -ForegroundColor Cyan
}
catch {
    Write-Host "`nUPLOAD ERROR: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    $Credential = $null
    $SecureToken = $null
    $Headers = $null
}
