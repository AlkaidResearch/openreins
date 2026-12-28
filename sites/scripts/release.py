from paper import OUT, REF, TAG, V1_REF, encode, sha


def manifest(data, hashes):
    return dict(
        sourceCommit=REF,
        sourceTag=TAG,
        brandV1Commit=V1_REF,
        sourceFiles=dict(sorted(hashes.items())),
        outputs={k + ".json": sha(encode(v)) for k, v in sorted(data.items()) if k != "manifest"},
        editedDatasets=sorted(
            k for k, v in data.items() if k != "manifest" and v["meta"]["edition"] == "edited"
        ),
    )


def save(data):
    OUT.mkdir(parents=True, exist_ok=True)
    for k, v in data.items():
        path = OUT / (k + ".json")
        tmp = path.with_suffix(".local")
        tmp.write_bytes(encode(v))
        tmp.replace(path)
