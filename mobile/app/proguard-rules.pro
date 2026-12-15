# The Power Trainer — app-level R8 rules.
# Retrofit 3, OkHttp 5, kotlinx-serialization, Hilt, Coil 3 and Compose ship
# their own consumer rules; only add rules here for a proven R8 failure.

# Keep line numbers for readable Play Console crash stacks (mapping.txt is
# uploaded with the bundle), but hide original source file names.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
